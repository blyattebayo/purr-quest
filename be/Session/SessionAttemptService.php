<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Session;

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Achievements\AchievementService;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Metrics\MetricsService;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Plugins\PurrQuest\Progression\ProgressionService;

/**
 * Игровой движок квеста (старт/финиш) поверх платформы данных ядра
 * (definition purr_quest.attempts). Начисление серверное и идемпотентное;
 * finish уже завершённой попытки возвращает сохранённый результат без повторного
 * награждения. Владелец попытки — author записи.
 */
final class SessionAttemptService
{
    private const DEF = PurrQuestContent::DEF_ATTEMPTS;

    public const STATUS_RUNNING = 'running';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_SAFE_STOP = 'safe_stop';
    public const STATUS_FAILED = 'failed';

    /** Тонкий сигнал реакции питомца (Ф1). Кормит награды, адаптацию, метрики. */
    public const OUTCOMES = ['calm', 'cautious', 'refused', 'stressed'];

    public function __construct(
        private readonly RecordStore $records,
        private readonly ProgramService $programs,
        private readonly RewardCalculator $rewards,
        private readonly ProgressionService $progression,
        private readonly AchievementService $achievements,
        private readonly EnrollmentService $enrollment,
        private readonly MetricsService $metrics,
        private readonly AttemptQuery $attemptQuery,
    ) {
    }

    /** Нормализует клиентский result ('safeStop') к каноническому ('safe_stop'). */
    public static function normalizeResult(string $result): string
    {
        return match ($result) {
            'completed' => self::STATUS_COMPLETED,
            'safeStop', 'safe_stop' => self::STATUS_SAFE_STOP,
            default => self::STATUS_FAILED,
        };
    }

    /**
     * Канонический статус из реакции питомца. calm/cautious — квест засчитан;
     * refused/stressed — это safe_stop (прогресс, не провал; снизим темп).
     */
    public static function statusForOutcome(string $outcome): string
    {
        return match ($outcome) {
            'calm', 'cautious' => self::STATUS_COMPLETED,
            'refused', 'stressed' => self::STATUS_SAFE_STOP,
            default => self::STATUS_SAFE_STOP,
        };
    }

    public function start(int $userId, string $programCode, string $stageCode, string $blockCode, ?int $petId = null): Attempt
    {
        $found = $this->programs->findBlock($programCode, $stageCode, $blockCode);
        $block = $found['block'] ?? null;
        if ($block === null || ($block['type'] ?? null) !== 'drill') {
            throw new \InvalidArgumentException("Drill '{$programCode}/{$stageCode}/{$blockCode}' not found.");
        }

        // Серверный гейт (B1): дрилл можно начать только когда питомец записан на
        // программу И этап дрилла — текущий (не заблокирован). Иначе XP/метрики
        // утекли бы за не-открытый контент. Гейт в источнике — нет attempt, нет утечки.
        if ($petId !== null) {
            $enrollment = $this->enrollment->enrollmentDtoFor($petId, $programCode);
            if ($enrollment === null || ($enrollment['status'] ?? null) !== EnrollmentService::STATUS_ACTIVE) {
                throw new QuestNotAvailableException("Pet {$petId} is not enrolled in program '{$programCode}'.");
            }
            if (($enrollment['currentStageCode'] ?? null) !== $stageCode) {
                throw new QuestNotAvailableException("Stage '{$stageCode}' is not the current stage for pet {$petId}.");
            }
        }

        $record = $this->records->create(self::DEF, [
            'pet_id' => $petId,
            'program_code' => $programCode,
            'stage_code' => $stageCode,
            'block_code' => $blockCode,
            'status' => self::STATUS_RUNNING,
            'difficulty' => is_string($block['difficulty'] ?? null) ? $block['difficulty'] : 'easy',
            'base_xp' => (int) ($block['base_xp'] ?? 15),
            'result' => null,
            'outcome' => null,
            'reps_done' => null,
            'awarded_xp' => null,
            'journal_note' => null,
            'day' => null,
            'started_at' => Carbon::now()->toIso8601String(),
            'finished_at' => null,
        ]);

        return Attempt::fromRecord($record);
    }

    /**
     * Финиширует квест. Идемпотентно: повторный finish не начисляет повторно.
     * Если задан $outcome (реакция питомца) — он определяет канонический статус
     * и кормит награды/адаптацию; иначе используется $result (явная остановка).
     *
     * @return array{attempt: Attempt, unlocked: list<\Plugins\PurrQuest\Content\Achievement>, graduated: list<array<string, mixed>>, masteredDrill: bool}
     */
    public function finish(Attempt $attempt, string $result, ?string $outcome = null, ?int $repsDone = null, ?string $note = null): array
    {
        if ($attempt->isFinished()) {
            return ['attempt' => $attempt, 'unlocked' => [], 'graduated' => [], 'masteredDrill' => false];
        }

        $normalized = $outcome !== null
            ? self::statusForOutcome($outcome)
            : self::normalizeResult($result);
        $awardedXp = $this->rewards->xp($attempt->baseXp, $attempt->difficulty, $normalized, $outcome);

        $overrides = [
            'status' => $normalized,
            'result' => $normalized,
            'outcome' => $outcome,
            'reps_done' => $repsDone,
            'awarded_xp' => $awardedXp,
            'day' => Carbon::today()->toDateString(),
            'finished_at' => Carbon::now()->toIso8601String(),
        ];
        if ($note !== null) {
            $overrides['journal_note'] = $note;
        }

        $updated = $this->records->update($attempt->id, $this->payload($attempt, $overrides));

        $unlocked = [];
        $graduated = [];
        $masteredDrill = false;

        // Экономика, стикеры и прогресс программ — только за meaningful-результаты
        // и при наличии питомца. applyFinish атомарно «застолбляет» попытку в ledger:
        // awarded=true только у первого finish; конкурентный/повторный получает false,
        // и тогда метрики/ачивки/прогресс НЕ запускаются повторно (идемпотентность, B2).
        if ($normalized !== self::STATUS_FAILED && $attempt->petId !== null) {
            $awarded = $this->progression->applyFinish(
                petId: $attempt->petId,
                userId: (int) $attempt->userId,
                attemptId: $attempt->id,
                xp: $awardedXp,
            );

            if ($awarded) {
                $graduated = $this->enrollment->recordDrillCompletion(
                    $attempt->petId,
                    $attempt->programCode,
                    $attempt->stageCode,
                    $attempt->blockCode,
                    $outcome,
                );
                $unlocked = $this->achievements->evaluate($attempt->petId, (int) $attempt->userId);

                // Видимый результат: outcome двигает поведенческие метрики питомца.
                $found = $this->programs->findBlock($attempt->programCode, $attempt->stageCode, $attempt->blockCode);
                if (is_array($found['block'] ?? null)) {
                    $this->metrics->applyEffectsFromOutcome($attempt->petId, $found['block']['affects_metrics'] ?? [], $outcome);
                }

                // «Навык освоен» — только когда course-дрилл реально достиг mastery_target
                // ИМЕННО этим заходом (1-й calm сегодня довёл число спокойных дней до цели).
                if ($outcome === 'calm' && $this->programs->findProgram($attempt->programCode)?->type === 'course') {
                    $target = max(1, (int) ($found['block']['mastery_target'] ?? 3));
                    $calmDays = $this->attemptQuery->calmMasteryDays($attempt->petId, $attempt->programCode, $attempt->stageCode, $attempt->blockCode);
                    $calmToday = $this->attemptQuery->calmAttemptsToday($attempt->petId, $attempt->programCode, $attempt->stageCode, $attempt->blockCode);
                    $masteredDrill = $calmDays === $target && $calmToday === 1;
                }
            }
        }

        return ['attempt' => Attempt::fromRecord($updated), 'unlocked' => $unlocked, 'graduated' => $graduated, 'masteredDrill' => $masteredDrill];
    }

    /** Попытка по id с проверкой владения. */
    public function ownedOrNull(int $userId, int $attemptId): ?Attempt
    {
        $record = $this->records->findIn(self::DEF, $attemptId);
        if ($record === null || $record->authorId !== $userId) {
            return null;
        }

        return Attempt::fromRecord($record);
    }

    public function updateNote(Attempt $attempt, ?string $note): Attempt
    {
        $record = $this->records->update($attempt->id, $this->payload($attempt, [
            'journal_note' => $note,
        ]));

        return Attempt::fromRecord($record);
    }

    /**
     * Последние завершённые попытки питомца (журнал).
     *
     * @return list<Attempt>
     */
    public function recentForPet(int $userId, int $petId, int $limit): array
    {
        return array_map(
            static fn (PluginRecord $r): Attempt => Attempt::fromRecord($r),
            $this->records->query(self::DEF)
                ->whereAuthor($userId)
                ->where('pet_id', $petId)
                ->whereNotNull('finished_at')
                ->orderByDesc('finished_at')
                ->limit($limit)
                ->get(),
        );
    }

    /**
     * Последние завершённые попытки питомца по конкретному drill (для адаптации).
     *
     * @return list<Attempt>
     */
    public function recentForPetDrill(int $petId, string $programCode, string $stageCode, string $blockCode, int $limit = 3): array
    {
        return array_map(
            static fn (PluginRecord $r): Attempt => Attempt::fromRecord($r),
            $this->records->query(self::DEF)
                ->where('pet_id', $petId)
                ->where('program_code', $programCode)
                ->where('stage_code', $stageCode)
                ->where('block_code', $blockCode)
                ->whereNotNull('finished_at')
                ->orderByDesc('finished_at')
                ->limit($limit)
                ->get(),
        );
    }

    /**
     * Payload для update (заменяет весь data_json): берём ХРАНИМЫЕ данные записи
     * и накладываем только переопределения. Так любое поле в хранилище (в т.ч.
     * добавленное в схему позже) сохраняется и не обнуляется реконструкцией из DTO
     * (B7). Совпадает с идиомой array_merge($record->data, …) в остальных сервисах.
     * Fallback на реконструкцию из DTO — только если запись внезапно не найдена.
     *
     * @param array<string, mixed> $overrides
     * @return array<string, mixed>
     */
    private function payload(Attempt $attempt, array $overrides = []): array
    {
        $record = $this->records->findIn(self::DEF, $attempt->id);
        $base = $record !== null ? $record->data : $this->reconstructPayload($attempt);

        return array_merge($base, $overrides);
    }

    /**
     * Резервная сборка payload из DTO (только если запись не найдена при update).
     *
     * @return array<string, mixed>
     */
    private function reconstructPayload(Attempt $attempt): array
    {
        return [
            'pet_id' => $attempt->petId,
            'program_code' => $attempt->programCode,
            'stage_code' => $attempt->stageCode,
            'block_code' => $attempt->blockCode,
            'status' => $attempt->status,
            'difficulty' => $attempt->difficulty,
            'base_xp' => $attempt->baseXp,
            'result' => $attempt->result,
            'outcome' => $attempt->outcome,
            'reps_done' => $attempt->repsDone,
            'awarded_xp' => $attempt->awardedXp,
            'journal_note' => $attempt->journalNote,
            'day' => $attempt->finishedAt !== null ? substr($attempt->finishedAt, 0, 10) : null,
            'started_at' => $attempt->startedAt,
            'finished_at' => $attempt->finishedAt,
        ];
    }
}
