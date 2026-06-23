<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Progression;

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;

/**
 * Серверный progression-ledger ПИТОМЦА на платформе данных ядра: уровень и streak.
 * Начисление идемпотентно по attempt_id (unique в ledger).
 * Прогресс привязан к pet_id.
 */
final class ProgressionService
{
    private const PROG = PurrQuestContent::DEF_PROGRESSION;
    private const EVENTS = PurrQuestContent::DEF_PROGRESSION_EVENTS;

    public function __construct(
        private readonly RecordStore $records,
        private readonly LevelCurve $curve,
    ) {
    }

    /**
     * Применяет результат квеста к экономике питомца (meaningful-результаты, pet_id != null).
     *
     * Возвращает true, ТОЛЬКО если начисление произошло именно этим вызовом (создан
     * ledger-event). При повторе/проигрыше гонки — false. Вызывающий по этому флагу
     * решает, запускать ли остальные побочные эффекты finish (метрики/ачивки/прогресс
     * программы), чтобы конкурентный двойной finish не задвоил их (B2).
     */
    public function applyFinish(int $petId, int $userId, int $attemptId, int $xp): bool
    {
        // Идемпотентность: ledger с этим attempt_id уже есть → ничего не начисляем.
        if ($this->records->query(self::EVENTS)->where('attempt_id', $attemptId)->exists()) {
            return false;
        }

        // Создаём событие ПЕРВЫМ (unique attempt_id — страховка от гонок): если
        // дубликат — этот finish «проиграл» гонку, выходим без повторного начисления.
        try {
            $this->records->create(self::EVENTS, [
                'attempt_id' => $attemptId,
                'pet_id' => $petId,
                'reason' => 'drill_finish',
                'xp' => $xp,
                'day' => Carbon::today()->toDateString(),
            ]);
        } catch (\Throwable $e) {
            if ($this->records->query(self::EVENTS)->where('attempt_id', $attemptId)->exists()) {
                return false;
            }
            throw $e;
        }

        $progression = $this->records->firstOrCreate(self::PROG, ['pet_id' => $petId], [
            'total_xp' => 0,
            'level' => 1,
            'streak_days' => 0,
            'longest_streak_days' => 0,
            'last_activity_date' => null,
        ]);

        $total = (int) $progression->get('total_xp') + $xp;
        [$streak, $longest, $lastDate] = $this->bumpStreak($progression);

        $this->records->update($progression->id, array_merge($progression->data, [
            'total_xp' => $total,
            'level' => $this->curve->levelForXp($total),
            'streak_days' => $streak,
            'longest_streak_days' => $longest,
            'last_activity_date' => $lastDate,
        ]));

        return true;
    }

    /** Сводка прогресса питомца (или дефолт, если питомца/прогресса нет). */
    public function summary(?int $petId): array
    {
        if ($petId === null) {
            return $this->emptySummary();
        }

        $progression = $this->records->query(self::PROG)->where('pet_id', $petId)->first();
        $level = $progression !== null ? (int) $progression->get('level', 1) : 1;

        return [
            'level' => $level,
            'totalXp' => $progression !== null ? (int) $progression->get('total_xp') : 0,
            'currentLevelXp' => $this->curve->cumulativeForLevel($level),
            'nextLevelXp' => $this->curve->cumulativeForLevel($level + 1),
            'streakDays' => $progression !== null ? (int) $progression->get('streak_days') : 0,
            'longestStreakDays' => $progression !== null ? (int) $progression->get('longest_streak_days') : 0,
            'weekActivity' => $this->weekActivity($petId),
        ];
    }

    /** @return array<string, mixed> */
    private function emptySummary(): array
    {
        return [
            'level' => 1,
            'totalXp' => 0,
            'currentLevelXp' => 0,
            'nextLevelXp' => $this->curve->cumulativeForLevel(2),
            'streakDays' => 0,
            'longestStreakDays' => 0,
            'weekActivity' => $this->weekActivity(null),
        ];
    }

    /**
     * Активность за последние 7 дней (для недельного календаря лапок).
     *
     * @return list<array{date: string, weekday: int, done: bool}>
     */
    private function weekActivity(?int $petId): array
    {
        $today = Carbon::today();
        $doneDates = [];
        if ($petId !== null) {
            $from = $today->copy()->subDays(6)->toDateString();
            foreach ($this->records->query(self::EVENTS)->where('pet_id', $petId)->where('day', '>=', $from)->get() as $row) {
                $doneDates[(string) $row->get('day')] = true;
            }
        }

        $week = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = $today->copy()->subDays($i);
            $week[] = [
                'date' => $day->toDateString(),
                'weekday' => (int) $day->isoWeekday(),
                'done' => isset($doneDates[$day->toDateString()]),
            ];
        }

        return $week;
    }

    /**
     * Streak по серверной дате: +1 за вчера→сегодня, сброс при разрыве.
     *
     * @return array{0: int, 1: int, 2: string} [streak, longest, lastActivityDate]
     */
    private function bumpStreak(PluginRecord $progression): array
    {
        $today = Carbon::today();
        $lastRaw = $progression->get('last_activity_date');
        $last = is_string($lastRaw) && $lastRaw !== '' ? Carbon::parse($lastRaw) : null;
        $streak = (int) $progression->get('streak_days');

        if ($last === null) {
            $streak = 1;
        } elseif ($last->isSameDay($today)) {
            $streak = max(1, $streak);
        } elseif ($last->copy()->addDay()->isSameDay($today)) {
            $streak += 1;
        } else {
            $streak = 1;
        }

        $longest = max((int) $progression->get('longest_streak_days'), $streak);

        return [$streak, $longest, $today->toDateString()];
    }
}
