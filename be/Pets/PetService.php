<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Pets;

use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;

/**
 * Управление питомцами пользователя (мультикот) поверх платформы данных ядра
 * (definition purr_quest.pets). Владение — по author записи (whereAuthor);
 * ровно один активный питомец на пользователя. Архивирование = soft-delete ядра.
 */
final class PetService
{
    private const DEF = PurrQuestContent::DEF_PETS;

    public function __construct(private readonly RecordStore $records)
    {
    }

    /** @return list<Pet> */
    public function forUser(int $userId): array
    {
        return array_map(
            static fn (PluginRecord $r): Pet => Pet::fromRecord($r),
            $this->records->query(self::DEF)->whereAuthor($userId)->orderByDesc('is_active')->get(),
        );
    }

    public function activePet(int $userId): ?Pet
    {
        $record = $this->records->query(self::DEF)
            ->whereAuthor($userId)
            ->orderByDesc('is_active')
            ->first();

        return $record !== null ? Pet::fromRecord($record) : null;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(int $userId, array $data): Pet
    {
        $isFirst = !$this->records->query(self::DEF)->whereAuthor($userId)->exists();

        $record = $this->records->create(self::DEF, [
            'name' => $data['name'],
            'avatar' => $data['avatar'] ?? null,
            'age' => $data['age'] ?? null,
            'personality' => $data['personality'] ?? [],
            'goals' => $data['goals'] ?? [],
            'is_active' => $isFirst,
        ]);

        return Pet::fromRecord($record);
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(Pet $pet, array $data): Pet
    {
        $partial = [];
        foreach (['name', 'avatar', 'age', 'personality', 'goals'] as $field) {
            if (array_key_exists($field, $data)) {
                $partial[$field] = $data[$field];
            }
        }

        $record = $this->records->update($pet->id, $partial);

        return Pet::fromRecord($record);
    }

    public function activate(int $userId, Pet $pet): Pet
    {
        foreach ($this->forUser($userId) as $other) {
            if ($other->isActive && $other->id !== $pet->id) {
                $this->records->update($other->id, ['is_active' => false]);
            }
        }

        $record = $this->records->update($pet->id, ['is_active' => true]);

        return Pet::fromRecord($record);
    }

    public function delete(int $userId, Pet $pet): void
    {
        $this->records->delete($pet->id); // архив = soft-delete ядра

        // Архивировали активного — активируем первого из оставшихся.
        if ($pet->isActive) {
            $next = $this->records->query(self::DEF)->whereAuthor($userId)->first();
            if ($next !== null) {
                $this->records->update($next->id, ['is_active' => true]);
            }
        }
    }

    /** Питомец по id с проверкой владения (и принадлежности определению pets). */
    public function ownedOrNull(int $userId, int $petId): ?Pet
    {
        $record = $this->records->findIn(self::DEF, $petId);
        if ($record === null || $record->authorId !== $userId) {
            return null;
        }

        return Pet::fromRecord($record);
    }
}
