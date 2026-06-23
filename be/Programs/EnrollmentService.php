<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Programs;

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\Program;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Content\ProgramStage;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Session\AttemptQuery;

/**
 * Запись питомца на программу, прогресс этапов, гейтинг и выпуск (Ф2).
 *
 * Модель v2: lesson/prep/log отмечаются как intro-прогресс этапа, drill mastery
 * считается из calm-попыток по уникальным дням. Stage выпускается, когда все drill
 * достигли mastery_target; habit-программы не выпускаются.
 */
final class EnrollmentService
{
    public const STATUS_ACTIVE = 'active';
    public const STATUS_GRADUATED = 'graduated';

    public function __construct(
        private readonly RecordStore $records,
        private readonly ProgramService $programs,
        private readonly AttemptQuery $attemptQuery,
    ) {
    }

    /** Запись на программу (идемпотентно). Возвращает DTO записи. */
    public function enroll(int $petId, string $programCode): array
    {
        $existing = $this->enrollmentRecord($petId, $programCode);
        if ($existing !== null) {
            return $this->enrollmentDto($existing);
        }

        $stages = $this->programs->stagesFor($programCode);
        $firstStage = $stages[0]->code ?? null;

        $record = $this->records->create(PurrQuestContent::DEF_ENROLLMENT, [
            'key' => $this->enrollmentKey($petId, $programCode),
            'pet_id' => $petId,
            'program_code' => $programCode,
            'status' => self::STATUS_ACTIVE,
            'current_stage_code' => $firstStage,
            'started_at' => Carbon::now()->toIso8601String(),
            'graduated_at' => null,
        ]);

        return $this->enrollmentDto($record);
    }

    /** @return list<array<string, mixed>> */
    public function recordDrillCompletion(int $petId, string $programCode, string $stageCode, string $blockCode, ?string $outcome): array
    {
        if ($outcome !== 'calm') {
            return [];
        }

        $enrollment = $this->enrollmentRecord($petId, $programCode);
        $stage = $this->programs->findStage($stageCode);
        $program = $this->programs->findProgram($programCode);
        if ($enrollment === null || $stage === null || $program === null || $enrollment->get('current_stage_code') !== $stageCode) {
            return [];
        }

        // Привычка не выпускается: дрилл повторяется ежедневно (см. doneToday()).
        if ($program->type === 'habit') {
            return [];
        }

        if (!$this->stageComplete($petId, $stage)) {
            return [];
        }

        $progress = $this->stageProgressRecord($petId, $stage->code);
        $completed = $this->completedBlockCodes($progress);
        $this->saveStageProgress($petId, $programCode, $stage->code, $completed, true, $progress);

        return [
            ['type' => 'stage', 'programCode' => $programCode, 'stageCode' => $stage->code, 'title' => $stage->title],
            ...$this->advance($enrollment, $programCode, $stage),
        ];
    }

    /**
     * Полный прогресс программы для питомца: запись + этапы с lock/done.
     *
     * @return array<string, mixed>
     */
    public function progressFor(int $petId, string $programCode): array
    {
        $enrollment = $this->enrollmentRecord($petId, $programCode);
        $enrollmentDto = $enrollment !== null ? $this->enrollmentDto($enrollment) : null;
        $currentStageCode = $enrollment?->get('current_stage_code');
        $stages = $this->programs->stagesFor($programCode);

        $currentOrder = null;
        foreach ($stages as $stage) {
            if ($stage->code === $currentStageCode) {
                $currentOrder = $stage->order;
            }
        }

        $progressByStage = $this->stageProgressMap($petId, $programCode);

        $stageDtos = array_map(function (ProgramStage $stage) use ($petId, $enrollmentDto, $currentOrder, $currentStageCode, $progressByStage): array {
            $sp = $progressByStage[$stage->code] ?? ['completedBlocks' => [], 'graduated' => false];
            $locked = $enrollmentDto === null
                || ($enrollmentDto['status'] === self::STATUS_ACTIVE && $currentOrder !== null && $stage->order > $currentOrder);

            return [
                'code' => $stage->code,
                'title' => $stage->title,
                'description' => $stage->description,
                'order' => $stage->order,
                'blocks' => $this->blocksWithProgress($petId, $stage, $sp['completedBlocks']),
                'completedBlockCodes' => $sp['completedBlocks'],
                'graduated' => $sp['graduated'],
                'locked' => $locked,
                'isCurrent' => $stage->code === $currentStageCode,
            ];
        }, $stages);

        return ['enrollment' => $enrollmentDto, 'stages' => $stageDtos];
    }

    /**
     * Единая модель прогресса программы — ОДИН источник для каталога, Home и
     * отчёта, чтобы цифры не расходились между экранами.
     *  - pct: смешанный процент (пройденные этапы целиком + доля текущего этапа);
     *  - stageNumber: «этап N из M» (1-based позиция текущего; M если выпущена);
     *  - stagesTotal / stagesGraduated.
     *
     * @return array{pct: int, stageNumber: int, stagesTotal: int, stagesGraduated: int}
     */
    public function programProgress(int $petId, string $programCode): array
    {
        $stages = $this->programs->stagesFor($programCode);
        $total = count($stages);
        if ($total === 0) {
            return ['pct' => 0, 'stageNumber' => 0, 'stagesTotal' => 0, 'stagesGraduated' => 0];
        }

        $map = $this->stageProgressMap($petId, $programCode);
        $graduated = 0;
        $blend = 0.0;
        $currentIndex = null; // 0-based индекс первого непройденного этапа
        $i = 0;
        foreach ($stages as $stage) {
            if ((bool) ($map[$stage->code]['graduated'] ?? false)) {
                $graduated++;
                $blend += 1.0;
            } elseif ($currentIndex === null) {
                $currentIndex = $i;
                $blend += $this->stageProgressPct($petId, $stage) / 100;
            }
            $i++;
        }

        return [
            'pct' => (int) round(100 * $blend / $total),
            'stageNumber' => $currentIndex === null ? $total : $currentIndex + 1,
            'stagesTotal' => $total,
            'stagesGraduated' => $graduated,
        ];
    }

    /** @return list<array<string, mixed>> DTO активных/выпущенных записей питомца */
    public function enrollmentsForPet(int $petId): array
    {
        return array_map(
            fn (PluginRecord $r): array => $this->enrollmentDto($r),
            $this->records->query(PurrQuestContent::DEF_ENROLLMENT)->where('pet_id', $petId)->get(),
        );
    }

    public function enrollmentDtoFor(int $petId, string $programCode): ?array
    {
        $record = $this->enrollmentRecord($petId, $programCode);

        return $record !== null ? $this->enrollmentDto($record) : null;
    }

    /**
     * Home-план: ведущий active course и следующее действие (stage_intro или drill).
     *
     * @return array<string, mixed>|null
     */
    public function activePlan(int $petId): ?array
    {
        $active = array_values(array_filter(
            $this->activeEnrollments($petId),
            fn (PluginRecord $record): bool => $this->programs->findProgram($record->string('program_code'))?->type === 'course',
        ));
        if ($active === []) {
            return null;
        }

        // Ведущая = с самой поздней датой старта.
        usort($active, static fn (PluginRecord $a, PluginRecord $b): int => strcmp((string) $b->get('started_at'), (string) $a->get('started_at')));
        $enrollment = $active[0];

        $programCode = $enrollment->string('program_code');
        $stageCode = (string) $enrollment->get('current_stage_code');
        $stage = $this->programs->findStage($stageCode);
        $program = $this->programs->findProgram($programCode);
        if ($stage === null || $program === null) {
            return null;
        }

        // Следующее действие = первый неосвоенный дрилл текущего этапа (intro-гейтинга нет).
        $nextAction = null;
        foreach ($stage->drillBlocks() as $block) {
            $code = (string) $block['code'];
            $target = $this->masteryTarget($block);
            $calmDays = $this->attemptQuery->calmMasteryDays($petId, $programCode, $stageCode, $code);
            if ($calmDays < $target) {
                $nextAction = [
                    'type' => 'drill',
                    'programCode' => $programCode,
                    'stageCode' => $stageCode,
                    'block' => [...$block, 'mastery' => ['calmDays' => $calmDays, 'target' => $target]],
                ];
                break;
            }
        }

        $prog = $this->programProgress($petId, $programCode);

        return [
            'programCode' => $programCode,
            'programTitle' => $program->title,
            'programIcon' => $program->icon,
            'programType' => $program->type,
            'stageCode' => $stageCode,
            'stageTitle' => $stage->title,
            'progressPct' => $prog['pct'],
            'stageNumber' => $prog['stageNumber'],
            'stagesTotal' => $prog['stagesTotal'],
            'nextAction' => $nextAction,
        ];
    }

    /**
     * Карточки привычек для Home: ведущий дрилл дня + флаг «сделано сегодня».
     *
     * @return list<array<string, mixed>>
     */
    public function habitCards(int $petId): array
    {
        $cards = [];
        foreach ($this->activeEnrollments($petId) as $enrollment) {
            $programCode = $enrollment->string('program_code');
            $program = $this->programs->findProgram($programCode);
            if ($program === null || $program->type !== 'habit') {
                continue;
            }
            $stage = $this->programs->stagesFor($programCode)[0] ?? null;
            $drill = $stage?->drillBlocks()[0] ?? null;
            $blockCode = is_string($drill['code'] ?? null) ? $drill['code'] : null;

            $cards[] = [
                'programCode' => $programCode,
                'programTitle' => $program->title,
                'programIcon' => $program->icon,
                'stageCode' => $stage?->code,
                'doneToday' => $stage !== null && $blockCode !== null && $this->attemptQuery->doneToday($petId, $programCode, $stage->code, $blockCode),
                'drill' => $drill,
            ];
        }

        return $cards;
    }

    // --- внутреннее ---

    /** Переход записи к следующему этапу или выпуск программы. */
    private function advance(PluginRecord $enrollment, string $programCode, ProgramStage $stage): array
    {
        $stages = $this->programs->stagesFor($programCode);
        $next = null;
        foreach ($stages as $candidate) {
            if ($candidate->order > $stage->order && ($next === null || $candidate->order < $next->order)) {
                $next = $candidate;
            }
        }

        if ($next !== null) {
            $this->records->update($enrollment->id, array_merge($enrollment->data, [
                'current_stage_code' => $next->code,
            ]));

            return [];
        }

        $this->records->update($enrollment->id, array_merge($enrollment->data, [
            'status' => self::STATUS_GRADUATED,
            'current_stage_code' => null,
            'graduated_at' => Carbon::now()->toIso8601String(),
        ]));

        $program = $this->programs->findProgram($programCode);

        return [['type' => 'program', 'programCode' => $programCode, 'title' => $program?->title ?? $programCode]];
    }

    private function stageComplete(int $petId, ProgramStage $stage): bool
    {
        $drills = $stage->drillBlocks();
        foreach ($drills as $block) {
            $code = is_string($block['code'] ?? null) ? $block['code'] : '';
            if ($this->attemptQuery->calmMasteryDays($petId, $stage->programCode, $stage->code, $code) < $this->masteryTarget($block)) {
                return false;
            }
        }

        return $drills !== [];
    }

    /** @return list<PluginRecord> */
    private function activeEnrollments(int $petId): array
    {
        return $this->records->query(PurrQuestContent::DEF_ENROLLMENT)
            ->where('pet_id', $petId)
            ->where('status', self::STATUS_ACTIVE)
            ->get();
    }

    private function enrollmentRecord(int $petId, string $programCode): ?PluginRecord
    {
        return $this->records->query(PurrQuestContent::DEF_ENROLLMENT)
            ->where('key', $this->enrollmentKey($petId, $programCode))
            ->first();
    }

    private function stageProgressRecord(int $petId, string $stageCode): ?PluginRecord
    {
        return $this->records->query(PurrQuestContent::DEF_STAGE_PROGRESS)
            ->where('key', $this->stageKey($petId, $stageCode))
            ->first();
    }

    /**
     * @return array<string, array{completedBlocks: list<string>, graduated: bool}>
     */
    private function stageProgressMap(int $petId, string $programCode): array
    {
        $map = [];
        $rows = $this->records->query(PurrQuestContent::DEF_STAGE_PROGRESS)
            ->where('pet_id', $petId)
            ->where('program_code', $programCode)
            ->get();
        foreach ($rows as $row) {
            $map[$row->string('stage_code')] = [
                'completedBlocks' => $this->completedBlockCodes($row),
                'graduated' => (bool) $row->get('graduated', false),
            ];
        }

        return $map;
    }

    /** @param list<string> $completed */
    private function saveStageProgress(int $petId, string $programCode, string $stageCode, array $completed, bool $graduated, ?PluginRecord $existing): PluginRecord
    {
        $payload = [
            'key' => $this->stageKey($petId, $stageCode),
            'pet_id' => $petId,
            'program_code' => $programCode,
            'stage_code' => $stageCode,
            'completed_block_codes' => array_values($completed),
            'graduated' => $graduated,
        ];

        return $existing === null
            ? $this->records->create(PurrQuestContent::DEF_STAGE_PROGRESS, $payload)
            : $this->records->update($existing->id, $payload);
    }

    /** @return array<string, mixed> */
    private function enrollmentDto(PluginRecord $record): array
    {
        $program = $this->programs->findProgram($record->string('program_code'));

        return [
            'programCode' => $record->string('program_code'),
            'programTitle' => $program?->title,
            'programIcon' => $program?->icon,
            'programType' => $program?->type,
            'status' => $record->string('status'),
            'currentStageCode' => $record->get('current_stage_code'),
            'startedAt' => $record->get('started_at'),
            'graduatedAt' => $record->get('graduated_at'),
        ];
    }

    private function enrollmentKey(int $petId, string $programCode): string
    {
        return $petId . ':' . $programCode;
    }

    private function stageKey(int $petId, string $stageCode): string
    {
        return $petId . ':' . $stageCode;
    }

    /** @return list<string> */
    private function completedBlockCodes(?PluginRecord $record): array
    {
        if ($record === null) {
            return [];
        }

        return array_values(array_filter($record->array('completed_block_codes'), 'is_string'));
    }

    /** @param array<string, mixed> $block */
    private function masteryTarget(array $block): int
    {
        return max(1, (int) ($block['mastery_target'] ?? 3));
    }

    /** @param list<string> $completedBlocks @return list<array<string, mixed>> */
    private function blocksWithProgress(int $petId, ProgramStage $stage, array $completedBlocks): array
    {
        $isHabit = $this->programs->findProgram($stage->programCode)?->type === 'habit';

        return array_map(function (array $block) use ($petId, $stage, $completedBlocks, $isHabit): array {
            $code = (string) ($block['code'] ?? '');
            if (($block['type'] ?? null) === 'drill') {
                // Привычка: «сделано сегодня» (сбрасывается по дням), без mastery.
                if ($isHabit) {
                    return [...$block, 'done' => $this->attemptQuery->doneToday($petId, $stage->programCode, $stage->code, $code)];
                }
                $target = $this->masteryTarget($block);
                $calmDays = $this->attemptQuery->calmMasteryDays($petId, $stage->programCode, $stage->code, $code);
                return [...$block, 'done' => $calmDays >= $target, 'mastery' => ['calmDays' => $calmDays, 'target' => $target]];
            }

            return [...$block, 'done' => in_array($code, $completedBlocks, true)];
        }, $stage->blocks);
    }

    /** Прогресс этапа = доля освоенных дриллов (intro не считается). */
    private function stageProgressPct(int $petId, ProgramStage $stage): int
    {
        $drills = $stage->drillBlocks();
        if ($drills === []) {
            return 0;
        }

        $done = 0;
        foreach ($drills as $block) {
            $code = (string) ($block['code'] ?? '');
            if ($this->attemptQuery->calmMasteryDays($petId, $stage->programCode, $stage->code, $code) >= $this->masteryTarget($block)) {
                $done++;
            }
        }

        return (int) round(100 * $done / count($drills));
    }
}
