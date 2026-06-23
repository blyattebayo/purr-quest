<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Content;

use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;

/**
 * Каталог программ и этапов поверх платформы данных ядра. Контент мал —
 * читаем целиком и мемоизируем в рамках запроса.
 */
final class ProgramService
{
    /** @var list<Program>|null */
    private ?array $programsMemo = null;

    /** @var list<ProgramStage>|null */
    private ?array $stagesMemo = null;

    public function __construct(private readonly RecordStore $records)
    {
    }

    /** @return list<Program> */
    public function programs(): array
    {
        $programs = $this->programsMemo ??= array_map(
            static fn (PluginRecord $r): Program => Program::fromRecord($r),
            $this->records->all(PurrQuestContent::DEF_PROGRAMS),
        );
        usort($programs, static fn (Program $a, Program $b): int => $a->order <=> $b->order);

        return $programs;
    }

    public function findProgram(string $code): ?Program
    {
        foreach ($this->programs() as $program) {
            if ($program->code === $code) {
                return $program;
            }
        }

        return null;
    }

    /** @return list<ProgramStage> все этапы (для общей выборки/мемоизации) */
    private function stages(): array
    {
        return $this->stagesMemo ??= array_map(
            static fn (PluginRecord $r): ProgramStage => ProgramStage::fromRecord($r),
            $this->records->all(PurrQuestContent::DEF_PROGRAM_STAGES),
        );
    }

    /** @return list<ProgramStage> этапы программы, упорядоченные по order */
    public function stagesFor(string $programCode): array
    {
        $stages = array_values(array_filter(
            $this->stages(),
            static fn (ProgramStage $s): bool => $s->programCode === $programCode,
        ));
        usort($stages, static fn (ProgramStage $a, ProgramStage $b): int => $a->order <=> $b->order);

        return $stages;
    }

    public function findStage(string $stageCode): ?ProgramStage
    {
        foreach ($this->stages() as $stage) {
            if ($stage->code === $stageCode) {
                return $stage;
            }
        }

        return null;
    }

    /** Этап программы, содержащий drill-блок. */
    public function stageForBlock(string $programCode, string $stageCode, string $blockCode): ?ProgramStage
    {
        foreach ($this->stagesFor($programCode) as $stage) {
            if ($stage->code === $stageCode && $stage->block($blockCode) !== null) {
                return $stage;
            }
        }

        return null;
    }

    /** @return array{stage: ProgramStage, block: array<string, mixed>}|null */
    public function findBlock(string $programCode, string $stageCode, string $blockCode): ?array
    {
        $stage = $this->stageForBlock($programCode, $stageCode, $blockCode);
        $block = $stage?->block($blockCode);
        if ($stage === null || $block === null) {
            return null;
        }

        return ['stage' => $stage, 'block' => $block];
    }
}
