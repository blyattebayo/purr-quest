<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Content;

use Polymorph\PluginSdk\Data\PluginRecord;

/** Достижение-стикер: контент (definition purr_quest.achievements) + условие выдачи. */
final class Achievement
{
    /**
     * @param array<string, mixed> $condition
     */
    public function __construct(
        public readonly int $id,
        public readonly string $code,
        public readonly string $title,
        public readonly string $emoji,
        public readonly string $description,
        public readonly string $category,
        public readonly array $condition,
        public readonly int $order,
    ) {
    }

    public static function fromRecord(PluginRecord $record): self
    {
        $condition = $record->array('condition');

        return new self(
            id: $record->id,
            code: $record->string('code'),
            title: $record->string('title'),
            emoji: $record->string('emoji', '🐾'),
            description: $record->string('description'),
            category: $record->string('category', 'general'),
            condition: $condition,
            order: (int) $record->get('order', 0),
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(bool $earned, ?string $earnedAt = null): array
    {
        return [
            'code' => $this->code,
            'title' => $this->title,
            'emoji' => $this->emoji,
            'description' => $this->description,
            'category' => $this->category,
            'earned' => $earned,
            'earnedAt' => $earnedAt,
        ];
    }
}
