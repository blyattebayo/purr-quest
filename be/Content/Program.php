<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Content;

use Polymorph\PluginSdk\Data\PluginRecord;

/** Дефиниция программы: линейный курс или фоновая привычка. */
final class Program
{
    /** @param list<string> $goalCodes */
    public function __construct(
        public readonly int $id,
        public readonly string $code,
        public readonly string $type,
        public readonly string $category,
        public readonly string $title,
        public readonly string $subtitle,
        public readonly string $description,
        public readonly string $outcomePromise,
        public readonly array $goalCodes,
        public readonly int $durationWeeks,
        public readonly string $difficulty,
        public readonly string $icon,
        public readonly int $order,
    ) {
    }

    public static function fromRecord(PluginRecord $record): self
    {
        return new self(
            id: $record->id,
            code: $record->string('code'),
            type: $record->string('type', 'course'),
            category: $record->string('category', 'general'),
            title: $record->string('title'),
            subtitle: $record->string('subtitle'),
            description: $record->string('description'),
            outcomePromise: $record->string('outcome_promise'),
            goalCodes: array_values(array_filter($record->array('goal_codes'), 'is_string')),
            durationWeeks: (int) $record->get('duration_weeks', 0),
            difficulty: $record->string('difficulty', 'easy'),
            icon: $record->string('icon'),
            order: (int) $record->get('order', 0),
        );
    }

    /** @return array<string, mixed> */
    public function toSummaryArray(): array
    {
        return [
            'code' => $this->code,
            'type' => $this->type,
            'category' => $this->category,
            'title' => $this->title,
            'subtitle' => $this->subtitle,
            'outcomePromise' => $this->outcomePromise,
            'goalCodes' => $this->goalCodes,
            'durationWeeks' => $this->durationWeeks,
            'difficulty' => $this->difficulty,
            'icon' => $this->icon,
            'order' => $this->order,
        ];
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [...$this->toSummaryArray(), 'description' => $this->description];
    }
}
