<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Achievements;

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\Achievement;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Session\SessionAttemptService;

/**
 * Стикеры-достижения питомца: вычисление выдачи по условиям и альбом.
 * Серверная выдача на finish (идемпотентна: unique pet_id+code).
 */
final class AchievementService
{
    public function __construct(
        private readonly PurrQuestContent $content,
        private readonly RecordStore $records,
    ) {
    }

    /**
     * Проверяет условия и выдаёт новые стикеры питомцу.
     *
     * @return list<Achievement> только что заработанные
     */
    public function evaluate(int $petId, int $userId): array
    {
        $earned = $this->earnedCodes($petId);
        $stats = $this->stats($petId);
        $newly = [];

        foreach ($this->content->achievements() as $achievement) {
            if (isset($earned[$achievement->code])) {
                continue;
            }
            if (!$this->isMet($achievement->condition, $stats)) {
                continue;
            }

            $this->records->firstOrCreate(
                PurrQuestContent::DEF_PET_ACHIEVEMENTS,
                ['key' => $petId . ':' . $achievement->code],
                ['pet_id' => $petId, 'achievement_code' => $achievement->code, 'earned_at' => Carbon::now()->toIso8601String()],
            );
            $newly[] = $achievement;
        }

        return $newly;
    }

    /**
     * Альбом стикеров питомца: все достижения с отметкой получения.
     *
     * @return list<array<string, mixed>>
     */
    public function album(?int $petId): array
    {
        $earned = $petId !== null ? $this->earnedRecords($petId) : [];

        return array_map(
            static fn (Achievement $a): array => $a->toArray(
                isset($earned[$a->code]),
                $earned[$a->code] ?? null,
            ),
            $this->content->achievements(),
        );
    }

    /** @return array<string, bool> */
    private function earnedCodes(int $petId): array
    {
        $codes = [];
        foreach ($this->records->query(PurrQuestContent::DEF_PET_ACHIEVEMENTS)->where('pet_id', $petId)->get() as $row) {
            $codes[(string) $row->get('achievement_code')] = true;
        }

        return $codes;
    }

    /** @return array<string, string|null> code => earnedAt iso */
    private function earnedRecords(int $petId): array
    {
        $records = [];
        foreach ($this->records->query(PurrQuestContent::DEF_PET_ACHIEVEMENTS)->where('pet_id', $petId)->get() as $row) {
            $earnedAt = $row->get('earned_at');
            $records[(string) $row->get('achievement_code')] = is_string($earnedAt) ? $earnedAt : null;
        }

        return $records;
    }

    /**
     * @param array<string, mixed> $condition
     * @param array<string, mixed> $stats
     */
    private function isMet(array $condition, array $stats): bool
    {
        $type = $condition['type'] ?? '';
        $n = (int) ($condition['n'] ?? 0);

        return match ($type) {
            'total_completed' => $stats['totalCompleted'] >= $n,
            'safe_stop_count' => $stats['safeStops'] >= $n,
            'streak' => $stats['streak'] >= $n,
            'total_xp' => $stats['totalXp'] >= $n,
            'drill_calm_days' => ($stats['byDrillCalmDays'][$condition['code'] ?? ''] ?? 0) >= $n,
            'program_graduated' => isset($stats['graduatedPrograms'][$condition['code'] ?? '']),
            default => false,
        };
    }

    /**
     * Текущие агрегаты питомца для проверки условий.
     *
     * @return array<string, mixed>
     */
    private function stats(int $petId): array
    {
        $attempts = $this->records->query(PurrQuestContent::DEF_ATTEMPTS)
            ->where('pet_id', $petId)
            ->whereIn('status', [SessionAttemptService::STATUS_COMPLETED, SessionAttemptService::STATUS_SAFE_STOP])
            ->get();

        $byDrillDays = [];
        $safeStops = 0;
        $totalCompleted = 0;
        foreach ($attempts as $attempt) {
            $code = (string) $attempt->get('block_code');
            $day = (string) ($attempt->get('day') ?: substr((string) $attempt->get('finished_at'), 0, 10));
            if ((string) $attempt->get('outcome') === 'calm' && $code !== '' && $day !== '') {
                $byDrillDays[$code][$day] = true;
            }
            if ((string) $attempt->get('status') === SessionAttemptService::STATUS_SAFE_STOP) {
                $safeStops++;
            }
            $totalCompleted++;
        }

        $progression = $this->records->query(PurrQuestContent::DEF_PROGRESSION)->where('pet_id', $petId)->first();

        $calmDays = [];
        foreach ($byDrillDays as $code => $days) {
            $calmDays[$code] = count($days);
        }

        $graduated = [];
        foreach ($this->records->query(PurrQuestContent::DEF_ENROLLMENT)->where('pet_id', $petId)->where('status', 'graduated')->get() as $row) {
            $graduated[(string) $row->get('program_code')] = true;
        }

        return [
            'totalCompleted' => $totalCompleted,
            'safeStops' => $safeStops,
            'byDrillCalmDays' => $calmDays,
            'streak' => $progression !== null ? (int) $progression->get('streak_days') : 0,
            'totalXp' => $progression !== null ? (int) $progression->get('total_xp') : 0,
            'graduatedPrograms' => $graduated,
        ];
    }
}
