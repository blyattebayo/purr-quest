<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Content;

use Polymorph\PluginSdk\Data\PluginRecord;

/** Этап программы — упорядоченный набор inline-блоков lesson/prep/drill/log. */
final class ProgramStage
{
    /** @param list<array<string, mixed>> $blocks */
    public function __construct(
        public readonly int $id,
        public readonly string $code,
        public readonly string $programCode,
        public readonly string $title,
        public readonly string $description,
        public readonly int $order,
        public readonly array $blocks,
    ) {
    }

    public static function fromRecord(PluginRecord $record): self
    {
        return new self(
            id: $record->id,
            code: $record->string('code'),
            programCode: $record->string('program_code'),
            title: $record->string('title'),
            description: $record->string('description'),
            order: (int) $record->get('order', 0),
            blocks: self::normalizeBlocks($record->get('blocks')),
        );
    }

    /** @return list<array<string, mixed>> */
    public function drillBlocks(): array
    {
        return array_values(array_filter(
            $this->blocks,
            static fn (array $block): bool => ($block['type'] ?? null) === 'drill',
        ));
    }

    /** @return array<string, mixed>|null */
    public function block(string $blockCode): ?array
    {
        foreach ($this->blocks as $block) {
            if (($block['code'] ?? null) === $blockCode) {
                return $block;
            }
        }

        return null;
    }

    /** @return list<string> */
    public function drillCodes(): array
    {
        return array_values(array_filter(array_map(
            static fn (array $block): ?string => ($block['type'] ?? null) === 'drill' && is_string($block['code'] ?? null)
                ? $block['code']
                : null,
            $this->blocks,
        )));
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'code' => $this->code,
            'programCode' => $this->programCode,
            'title' => $this->title,
            'description' => $this->description,
            'order' => $this->order,
            'blocks' => $this->blocks,
        ];
    }

    /** @return list<array<string, mixed>> */
    private static function normalizeBlocks(mixed $raw): array
    {
        if (!is_array($raw)) {
            return [];
        }

        $blocks = [];
        foreach ($raw as $block) {
            if (!is_array($block)) {
                continue;
            }
            $type = $block['type'] ?? null;
            $code = $block['code'] ?? null;
            if (!is_string($type) || !in_array($type, ['lesson', 'prep', 'drill', 'log'], true) || !is_string($code) || $code === '') {
                continue;
            }
            $blocks[] = $block;
        }

        return $blocks;
    }
}
