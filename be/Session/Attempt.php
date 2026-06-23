<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Session;

use Polymorph\PluginSdk\Data\PluginRecord;

/**
 * Доменное представление попытки drill-блока поверх записи платформы данных ядра
 * (definition purr_quest.attempts). Владелец — author записи.
 */
final class Attempt
{
    public function __construct(
        public readonly int $id,
        public readonly ?int $userId,
        public readonly ?int $petId,
        public readonly string $programCode,
        public readonly string $stageCode,
        public readonly string $blockCode,
        public readonly string $status,
        public readonly string $difficulty,
        public readonly int $baseXp,
        public readonly ?string $result,
        public readonly ?int $awardedXp,
        public readonly ?string $journalNote,
        public readonly ?string $startedAt,
        public readonly ?string $finishedAt,
        public readonly ?string $outcome = null,
        public readonly ?int $repsDone = null,
    ) {
    }

    public static function fromRecord(PluginRecord $record): self
    {
        return new self(
            id: $record->id,
            userId: $record->authorId,
            petId: self::intOrNull($record->get('pet_id')),
            programCode: $record->string('program_code'),
            stageCode: $record->string('stage_code'),
            blockCode: $record->string('block_code'),
            status: $record->string('status'),
            difficulty: $record->string('difficulty'),
            baseXp: (int) ($record->get('base_xp') ?? 0),
            result: self::stringOrNull($record->get('result')),
            awardedXp: self::intOrNull($record->get('awarded_xp')),
            journalNote: self::stringOrNull($record->get('journal_note')),
            startedAt: self::stringOrNull($record->get('started_at')),
            finishedAt: self::stringOrNull($record->get('finished_at')),
            outcome: self::stringOrNull($record->get('outcome')),
            repsDone: self::intOrNull($record->get('reps_done')),
        );
    }

    public function isFinished(): bool
    {
        return $this->finishedAt !== null;
    }

    /** @return array<string, mixed> */
    public function toDto(): array
    {
        return [
            'id' => $this->id,
            'programCode' => $this->programCode,
            'stageCode' => $this->stageCode,
            'blockCode' => $this->blockCode,
            'status' => $this->status,
            'difficulty' => $this->difficulty,
            'result' => $this->result,
            'awardedXp' => $this->awardedXp,
            'startedAt' => $this->startedAt,
            'finishedAt' => $this->finishedAt,
            'journalNote' => $this->journalNote,
            'outcome' => $this->outcome,
            'repsDone' => $this->repsDone,
        ];
    }

    private static function intOrNull(mixed $value): ?int
    {
        return is_numeric($value) ? (int) $value : null;
    }

    private static function stringOrNull(mixed $value): ?string
    {
        return is_string($value) && $value !== '' ? $value : (is_numeric($value) ? (string) $value : null);
    }
}
