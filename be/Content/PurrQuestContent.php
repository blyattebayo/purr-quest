<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Content;

use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;
use Polymorph\PluginSdk\Validation\ValidationConstraints;

/**
 * Каталог PurrQuest v2 поверх платформы данных ядра.
 *
 * Контент живёт записями definitions purr_quest.{programs,program_stages}.
 * v2 использует course/habit программы с inline-блоками lesson/prep/drill/log.
 * Чтения мемоизируются в рамках запроса — каталог мал.
 */
final class PurrQuestContent
{
    // Голые имена сущностей: внутренний slug storage key схемы строит ядро
    // (schemas.code становится plugin__purr_quest__achievements и т.д.).
    public const DEF_ACHIEVEMENTS = 'achievements';

    /** Ф2: программы (многонедельные курсы) и их этапы. */
    public const DEF_PROGRAMS = 'programs';
    public const DEF_PROGRAM_STAGES = 'program_stages';

    /** Операционные сущности на платформе данных ядра (миграция со своих таблиц). */
    public const DEF_PETS = 'pets';
    public const DEF_ATTEMPTS = 'attempts';
    public const DEF_PROGRESSION = 'progression';
    public const DEF_PROGRESSION_EVENTS = 'progression_events';
    public const DEF_PET_ACHIEVEMENTS = 'pet_achievements';

    /** Ф2: запись питомца на программу + прогресс этапов (per-pet). */
    public const DEF_ENROLLMENT = 'program_enrollment';
    public const DEF_STAGE_PROGRESS = 'stage_progress';

    /** Ф3: онбординг-ассессмент питомца (per-pet). */
    public const DEF_ASSESSMENT = 'pet_assessment';

    /** Ф4: поведенческие метрики во времени (per-pet, append-only). */
    public const DEF_METRICS = 'pet_metrics';

    public const SCHEMA_VERSION = 5;

    /** @var list<Achievement>|null */
    private ?array $achievementsMemo = null;

    public function __construct(private readonly RecordStore $records)
    {
    }

    /** Идемпотентный сидинг схем (вызывается из onEnable провайдера). */
    public static function seedDefinitions(DefinitionSeeder $seeder, ValidationConstraints $rules): void
    {
        // Программы v2: course выпускается, habit бесконечный и работает на streak.
        $seeder->ensureDefinition(self::DEF_PROGRAMS, [
            'name' => 'PurrQuest Programs',
            'fields' => [
                ['name' => 'code', 'type' => 'string', 'rules' => ['required' => true, 'regex' => $rules->slug()->phpPattern()], 'indexed' => true],
                ['name' => 'type', 'type' => 'string', 'rules' => ['required' => true, 'in' => ['course', 'habit']], 'indexed' => true],
                ['name' => 'category', 'type' => 'string', 'rules' => ['required' => true], 'indexed' => true],
                ['name' => 'title', 'type' => 'string', 'rules' => ['required' => true]],
                ['name' => 'subtitle', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'description', 'type' => 'text', 'rules' => ['nullable' => true]],
                ['name' => 'outcome_promise', 'type' => 'text', 'rules' => ['nullable' => true]],
                ['name' => 'goal_codes', 'type' => 'string', 'cardinality' => 'many', 'rules' => ['nullable' => true]],
                ['name' => 'duration_weeks', 'type' => 'int', 'rules' => ['nullable' => true]],
                ['name' => 'difficulty', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'icon', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'order', 'type' => 'int', 'rules' => ['nullable' => true]],
                ['name' => 'schema_version', 'type' => 'int', 'rules' => ['nullable' => true]],
            ],
        ]);

        // Этапы программы: упорядоченный набор inline-блоков; гейтинг по order.
        $seeder->ensureDefinition(self::DEF_PROGRAM_STAGES, [
            'name' => 'PurrQuest Program Stages',
            'fields' => [
                ['name' => 'code', 'type' => 'string', 'rules' => ['required' => true, 'regex' => $rules->slug()->phpPattern()], 'indexed' => true],
                ['name' => 'program_code', 'type' => 'string', 'rules' => ['required' => true], 'indexed' => true],
                ['name' => 'title', 'type' => 'string', 'rules' => ['required' => true]],
                ['name' => 'description', 'type' => 'text', 'rules' => ['nullable' => true]],
                ['name' => 'order', 'type' => 'int', 'rules' => ['nullable' => true]],
                ['name' => 'blocks', 'type' => 'json', 'rules' => ['nullable' => true]],
                ['name' => 'schema_version', 'type' => 'int', 'rules' => ['nullable' => true]],
            ],
        ]);

        $seeder->ensureDefinition(self::DEF_ACHIEVEMENTS, [
            'name' => 'PurrQuest Achievements',
            'fields' => [
                ['name' => 'code', 'type' => 'string', 'rules' => ['required' => true, 'regex' => $rules->slug()->phpPattern()], 'indexed' => true],
                ['name' => 'title', 'type' => 'string', 'rules' => ['required' => true]],
                ['name' => 'emoji', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'description', 'type' => 'text', 'rules' => ['nullable' => true]],
                ['name' => 'category', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'condition', 'type' => 'json', 'rules' => ['nullable' => true]],
                ['name' => 'order', 'type' => 'int', 'rules' => ['nullable' => true]],
            ],
        ]);

        // Питомцы — операционная сущность на платформе данных ядра (владелец = author_id).
        $seeder->ensureDefinition(self::DEF_PETS, [
            'name' => 'PurrQuest Pets',
            'fields' => [
                ['name' => 'name', 'type' => 'string', 'rules' => ['required' => true, 'max' => 60]],
                ['name' => 'avatar', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'age', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'personality', 'type' => 'json', 'rules' => ['nullable' => true]],
                ['name' => 'goals', 'type' => 'json', 'rules' => ['nullable' => true]],
                ['name' => 'is_active', 'type' => 'bool', 'indexed' => true],
            ],
        ]);

        // Попытки drill-блоков — игровой цикл (старт→финиш), server-authoritative.
        $seeder->ensureDefinition(self::DEF_ATTEMPTS, [
            'name' => 'PurrQuest Attempts',
            'fields' => [
                ['name' => 'pet_id', 'type' => 'int', 'rules' => ['nullable' => true], 'indexed' => true],
                ['name' => 'program_code', 'type' => 'string', 'indexed' => true],
                ['name' => 'stage_code', 'type' => 'string', 'indexed' => true],
                ['name' => 'block_code', 'type' => 'string', 'indexed' => true],
                ['name' => 'status', 'type' => 'string', 'indexed' => true],
                ['name' => 'difficulty', 'type' => 'string'],
                ['name' => 'base_xp', 'type' => 'int'],
                ['name' => 'result', 'type' => 'string', 'rules' => ['nullable' => true]],
                // Ф1: тонкий сигнал реакции питомца (calm/cautious/refused/stressed)
                // и фактические повторения — кормят адаптивный движок и метрики.
                ['name' => 'outcome', 'type' => 'string', 'rules' => ['nullable' => true], 'indexed' => true],
                ['name' => 'reps_done', 'type' => 'int', 'rules' => ['nullable' => true]],
                ['name' => 'awarded_xp', 'type' => 'int', 'rules' => ['nullable' => true]],
                ['name' => 'journal_note', 'type' => 'text', 'rules' => ['nullable' => true]],
                ['name' => 'day', 'type' => 'string', 'rules' => ['nullable' => true], 'indexed' => true],
                ['name' => 'started_at', 'type' => 'datetime'],
                ['name' => 'finished_at', 'type' => 'datetime', 'rules' => ['nullable' => true], 'indexed' => true],
            ],
        ]);

        // Прогресс питомца — одна запись на питомца (pet_id unique).
        $seeder->ensureDefinition(self::DEF_PROGRESSION, [
            'name' => 'PurrQuest Progression',
            'fields' => [
                ['name' => 'pet_id', 'type' => 'int', 'unique' => true],
                ['name' => 'total_xp', 'type' => 'int'],
                ['name' => 'level', 'type' => 'int'],
                ['name' => 'streak_days', 'type' => 'int'],
                ['name' => 'longest_streak_days', 'type' => 'int'],
                ['name' => 'last_activity_date', 'type' => 'string', 'rules' => ['nullable' => true]],
            ],
        ]);

        // Леджер начислений — идемпотентность по attempt_id (unique).
        $seeder->ensureDefinition(self::DEF_PROGRESSION_EVENTS, [
            'name' => 'PurrQuest Progression Events',
            'fields' => [
                ['name' => 'attempt_id', 'type' => 'int', 'unique' => true],
                ['name' => 'pet_id', 'type' => 'int', 'indexed' => true],
                ['name' => 'reason', 'type' => 'string'],
                ['name' => 'xp', 'type' => 'int'],
                ['name' => 'day', 'type' => 'string', 'indexed' => true],
            ],
        ]);

        // Полученные стикеры питомца — одна запись на (питомец, ачивку).
        // Композитная уникальность через строковый ключ "petId:code".
        $seeder->ensureDefinition(self::DEF_PET_ACHIEVEMENTS, [
            'name' => 'PurrQuest Pet Achievements',
            'fields' => [
                ['name' => 'key', 'type' => 'string', 'unique' => true],
                ['name' => 'pet_id', 'type' => 'int', 'indexed' => true],
                ['name' => 'achievement_code', 'type' => 'string'],
                ['name' => 'earned_at', 'type' => 'datetime'],
            ],
        ]);

        // Запись питомца на программу — одна на (питомец, программа).
        // Композитная уникальность через строковый ключ "petId:programCode".
        $seeder->ensureDefinition(self::DEF_ENROLLMENT, [
            'name' => 'PurrQuest Program Enrollment',
            'fields' => [
                ['name' => 'key', 'type' => 'string', 'unique' => true],
                ['name' => 'pet_id', 'type' => 'int', 'indexed' => true],
                ['name' => 'program_code', 'type' => 'string', 'indexed' => true],
                ['name' => 'status', 'type' => 'string'],
                ['name' => 'current_stage_code', 'type' => 'string', 'rules' => ['nullable' => true]],
                ['name' => 'started_at', 'type' => 'datetime'],
                ['name' => 'graduated_at', 'type' => 'datetime', 'rules' => ['nullable' => true]],
            ],
        ]);

        // Прогресс этапа: lesson/prep/log completed; drill mastery считается из attempts.
        $seeder->ensureDefinition(self::DEF_STAGE_PROGRESS, [
            'name' => 'PurrQuest Stage Progress',
            'fields' => [
                ['name' => 'key', 'type' => 'string', 'unique' => true],
                ['name' => 'pet_id', 'type' => 'int', 'indexed' => true],
                ['name' => 'program_code', 'type' => 'string', 'indexed' => true],
                ['name' => 'stage_code', 'type' => 'string'],
                ['name' => 'completed_block_codes', 'type' => 'string', 'cardinality' => 'many', 'rules' => ['nullable' => true]],
                ['name' => 'graduated', 'type' => 'bool'],
            ],
        ]);

        // Ассессмент питомца — одна запись на питомца (pet_id unique).
        $seeder->ensureDefinition(self::DEF_ASSESSMENT, [
            'name' => 'PurrQuest Pet Assessment',
            'fields' => [
                ['name' => 'pet_id', 'type' => 'int', 'unique' => true],
                ['name' => 'answers', 'type' => 'json', 'rules' => ['nullable' => true]],
                ['name' => 'derived_profile', 'type' => 'json', 'rules' => ['nullable' => true]],
                ['name' => 'recommended_program_codes', 'type' => 'string', 'cardinality' => 'many', 'rules' => ['nullable' => true]],
                ['name' => 'updated_at', 'type' => 'datetime'],
            ],
        ]);

        // Поведенческие метрики — append-only серия (pet_id, metric_code, day).
        $seeder->ensureDefinition(self::DEF_METRICS, [
            'name' => 'PurrQuest Pet Metrics',
            'fields' => [
                ['name' => 'pet_id', 'type' => 'int', 'indexed' => true],
                ['name' => 'metric_code', 'type' => 'string', 'indexed' => true],
                ['name' => 'value', 'type' => 'int'],
                ['name' => 'source', 'type' => 'string'],
                ['name' => 'day', 'type' => 'string', 'indexed' => true],
                ['name' => 'recorded_at', 'type' => 'datetime'],
            ],
        ]);
    }

    /**
     * Идемпотентный сидинг стартового контента: создаёт отсутствующие по коду
     * записи, существующие не трогает (эволюция — через админку/новые seed-коды).
     */
    public function seedContent(): void
    {
        $seed = $this->loadSeed();

        // Версионируемый контент: создаём отсутствующее; существующее с устаревшим
        // schema_version пере-применяем из seed (контент — источник истины в seed-коде).
        $this->seedVersioned(self::DEF_PROGRAMS, $seed['programs'] ?? []);
        $this->seedVersioned(self::DEF_PROGRAM_STAGES, $seed['program_stages'] ?? []);

        $existingAchievements = [];
        foreach ($this->records->all(self::DEF_ACHIEVEMENTS) as $record) {
            $existingAchievements[$record->string('code')] = true;
        }
        foreach ($seed['achievements'] ?? [] as $achievement) {
            if (is_array($achievement) && !isset($existingAchievements[$achievement['code'] ?? ''])) {
                $this->records->create(self::DEF_ACHIEVEMENTS, $achievement);
            }
        }

        $this->flush();
    }

    /**
     * Идемпотентный сидинг по коду с версионированием: отсутствующее создаём,
     * устаревшее (schema_version < текущей) пере-применяем из seed.
     *
     * @param list<mixed> $items
     */
    private function seedVersioned(string $def, array $items): void
    {
        $existing = [];
        foreach ($this->records->all($def) as $record) {
            $existing[$record->string('code')] = [
                'id' => $record->id,
                'version' => (int) $record->get('schema_version', 0),
            ];
        }
        foreach ($items as $item) {
            if (!is_array($item)) {
                continue;
            }
            $code = $item['code'] ?? '';
            $payload = ['schema_version' => self::SCHEMA_VERSION, ...$item];
            if (!isset($existing[$code])) {
                $this->records->create($def, $payload);
            } elseif ($existing[$code]['version'] < self::SCHEMA_VERSION) {
                $this->records->update($existing[$code]['id'], $payload);
            }
        }
    }

    /** @return list<Achievement> */
    public function achievements(): array
    {
        $achievements = $this->achievementsMemo ??= array_map(
            static fn (PluginRecord $r): Achievement => Achievement::fromRecord($r),
            $this->records->all(self::DEF_ACHIEVEMENTS),
        );
        usort($achievements, static fn (Achievement $a, Achievement $b): int => $a->order <=> $b->order);

        return $achievements;
    }

    private function flush(): void
    {
        $this->achievementsMemo = null;
    }

    /**
     * @return array{programs?: list<mixed>, program_stages?: list<mixed>, achievements?: list<mixed>}
     */
    private function loadSeed(): array
    {
        $path = __DIR__ . '/../data/content.json';
        $raw = is_file($path) ? (string) file_get_contents($path) : '';
        $decoded = $raw !== '' ? json_decode($raw, true) : null;

        return is_array($decoded) ? $decoded : [];
    }
}
