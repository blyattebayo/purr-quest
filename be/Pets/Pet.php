<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Pets;

use Polymorph\PluginSdk\Data\PluginRecord;

/**
 * Доменное представление питомца поверх записи платформы данных ядра
 * (definition purr_quest.pets). Владелец — author записи.
 */
final class Pet
{
    /**
     * @param list<string> $personality
     * @param list<string> $goals
     */
    public function __construct(
        public readonly int $id,
        public readonly ?int $userId,
        public readonly string $name,
        public readonly ?string $avatar,
        public readonly ?string $age,
        public readonly array $personality,
        public readonly array $goals,
        public readonly bool $isActive,
    ) {
    }

    public static function fromRecord(PluginRecord $record): self
    {
        $avatar = $record->get('avatar');
        $age = $record->get('age');

        return new self(
            id: $record->id,
            userId: $record->authorId,
            name: $record->string('name'),
            avatar: is_string($avatar) ? $avatar : null,
            age: is_string($age) ? $age : null,
            personality: array_values(array_filter($record->array('personality'), 'is_string')),
            goals: array_values(array_filter($record->array('goals'), 'is_string')),
            isActive: $record->bool('is_active'),
        );
    }

    /** @return array<string, mixed> */
    public function toDto(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'avatar' => $this->avatar,
            'age' => $this->age,
            'personality' => $this->personality,
            'goals' => $this->goals,
            'isActive' => $this->isActive,
        ];
    }
}
