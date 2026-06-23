<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Assessment;

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Metrics\MetricsService;
use Plugins\PurrQuest\Programs\EnrollmentService;

/**
 * Онбординг-ассессмент питомца (Ф3): опросник → производный профиль
 * (страх/общительность/энергия/проблемы) → рекомендованные программы.
 * Ведущая программа авто-подключается. Скоринг чистый и детерминированный.
 */
final class AssessmentService
{
    public function __construct(
        private readonly RecordStore $records,
        private readonly ProgramService $programs,
        private readonly EnrollmentService $enrollment,
        private readonly MetricsService $metrics,
    ) {
    }

    /**
     * Опросник для FE (вопросы + варианты). Скоринг — на сервере (см. score()).
     *
     * @return list<array<string, mixed>>
     */
    public function questions(): array
    {
        return [
            ['code' => 'temperament', 'type' => 'single', 'title' => 'Какой характер у кошки?', 'options' => [
                ['value' => 'calm', 'label' => 'Спокойный'],
                ['value' => 'curious', 'label' => 'Любопытный'],
                ['value' => 'shy', 'label' => 'Пугливый'],
                ['value' => 'energetic', 'label' => 'Энергичный'],
            ]],
            ['code' => 'new_things', 'type' => 'single', 'title' => 'Как реагирует на новое — звуки, гостей?', 'options' => [
                ['value' => 'calm', 'label' => 'Спокойно изучает'],
                ['value' => 'wary', 'label' => 'Настораживается'],
                ['value' => 'hides', 'label' => 'Прячется'],
                ['value' => 'panics', 'label' => 'Паникует'],
            ]],
            ['code' => 'handling', 'type' => 'single', 'title' => 'Как относится к рукам и ласке?', 'options' => [
                ['value' => 'loves', 'label' => 'Любит'],
                ['value' => 'tolerates', 'label' => 'Терпит'],
                ['value' => 'avoids', 'label' => 'Избегает'],
                ['value' => 'defensive', 'label' => 'Резко защищается: кусает или царапает'],
            ]],
            ['code' => 'environment', 'type' => 'single', 'title' => 'Образ жизни?', 'options' => [
                ['value' => 'indoor', 'label' => 'Только дома'],
                ['value' => 'balcony', 'label' => 'Дом + балкон'],
                ['value' => 'walks', 'label' => 'Бывает на улице'],
            ]],
            ['code' => 'companions', 'type' => 'multi', 'title' => 'Кто ещё живёт дома?', 'options' => [
                ['value' => 'alone', 'label' => 'Только кошка'],
                ['value' => 'cat', 'label' => 'Другая кошка'],
                ['value' => 'dog', 'label' => 'Собака'],
                ['value' => 'kids', 'label' => 'Дети'],
            ]],
            ['code' => 'companion_stress', 'type' => 'multi', 'title' => 'Есть ли напряжение с теми, кто живёт дома?', 'options' => [
                ['value' => 'none', 'label' => 'Нет заметного напряжения'],
                ['value' => 'chasing', 'label' => 'Есть погоня или преследование'],
                ['value' => 'hiding', 'label' => 'Кошка прячется от детей, гостей или животных'],
                ['value' => 'blocked_resources', 'label' => 'Кто-то блокирует лоток, миску или проход'],
                ['value' => 'rough_touch', 'label' => 'Дети или гости тянут руки слишком резко'],
            ]],
            ['code' => 'concerns', 'type' => 'multi', 'title' => 'Что сейчас беспокоит?', 'options' => [
                ['value' => 'none', 'label' => 'Ничего особенного'],
                ['value' => 'litterbox', 'label' => 'Лоток / метки'],
                ['value' => 'play_biting', 'label' => 'Кусает в игре'],
                ['value' => 'fear_aggression', 'label' => 'Шипит или нападает от страха'],
                ['value' => 'handling_aggression', 'label' => 'Кусает при руках, груминге или переносе'],
                ['value' => 'scratching', 'label' => 'Царапает мебель'],
                ['value' => 'stress', 'label' => 'Тревожность'],
            ]],
            ['code' => 'litter_red_flags', 'type' => 'multi', 'title' => 'Есть ли срочные признаки по лотку?', 'options' => [
                ['value' => 'none', 'label' => 'Нет таких признаков'],
                ['value' => 'blood', 'label' => 'Кровь или розовый цвет'],
                ['value' => 'straining', 'label' => 'Часто садится, но почти нет результата'],
                ['value' => 'pain', 'label' => 'Кричит, резко напрягается или выглядит болезненно'],
                ['value' => 'sudden_change', 'label' => 'Резкое изменение мочеиспускания или стула'],
            ]],
            ['code' => 'scratch_context', 'type' => 'multi', 'title' => 'Где и когда чаще царапает?', 'options' => [
                ['value' => 'none', 'label' => 'Не актуально'],
                ['value' => 'sofa', 'label' => 'Диван или кресло'],
                ['value' => 'wallpaper', 'label' => 'Обои или углы стен'],
                ['value' => 'carpet', 'label' => 'Ковёр или горизонтальная поверхность'],
                ['value' => 'after_sleep', 'label' => 'После сна'],
                ['value' => 'after_stress', 'label' => 'После стресса или конфликта'],
                ['value' => 'attention', 'label' => 'Когда хочет внимания'],
            ]],
            ['code' => 'carrier_level', 'type' => 'single', 'title' => 'Что уже умеет с переноской?', 'options' => [
                ['value' => 'afraid_seen', 'label' => 'Боится уже при виде переноски'],
                ['value' => 'sniffs', 'label' => 'Подходит или нюхает'],
                ['value' => 'enters', 'label' => 'Иногда заходит внутрь'],
                ['value' => 'door_ok', 'label' => 'Спокойно переносит дверцу'],
                ['value' => 'rides', 'label' => 'Уже ездил, но нужна устойчивость'],
            ]],
            ['code' => 'harness_level', 'type' => 'single', 'title' => 'Что уже умеет со шлейкой?', 'options' => [
                ['value' => 'never_seen', 'label' => 'Шлейку ещё не видел'],
                ['value' => 'sniffs', 'label' => 'Нюхает или подходит'],
                ['value' => 'touch_ok', 'label' => 'Терпит короткое касание'],
                ['value' => 'wears_home', 'label' => 'Носил дома'],
                ['value' => 'outside', 'label' => 'Уже выходил на улицу'],
            ]],
            ['code' => 'goals', 'type' => 'multi', 'title' => 'Чего хотите достичь?', 'options' => [
                ['value' => 'walk', 'label' => 'Спокойный выгул'],
                ['value' => 'travel', 'label' => 'Поездки без стресса'],
                ['value' => 'commands', 'label' => 'Команды'],
                ['value' => 'routine', 'label' => 'Ежедневные ритуалы'],
                ['value' => 'behavior', 'label' => 'Поведение и связь'],
                ['value' => 'litterbox', 'label' => 'Лоток без стресса'],
                ['value' => 'health', 'label' => 'Здоровье и наблюдения'],
            ]],
            ['code' => 'age', 'type' => 'single', 'title' => 'Возраст?', 'options' => [
                ['value' => 'kitten', 'label' => 'Котёнок (до 1 года)'],
                ['value' => 'young', 'label' => 'Молодой (1–3)'],
                ['value' => 'adult', 'label' => 'Взрослый (3–8)'],
                ['value' => 'senior', 'label' => 'Пожилой (8+)'],
            ]],
        ];
    }

    /**
     * Производный профиль из ответов. Все шкалы 0..10.
     *
     * @param array<string, mixed> $answers
     * @return array<string, mixed>
     */
    public function score(array $answers): array
    {
        $single = static fn (string $key): ?string => is_string($answers[$key] ?? null) ? $answers[$key] : null;
        $multi = static function (string $key) use ($answers): array {
            $v = $answers[$key] ?? [];
            return is_array($v) ? array_values(array_filter($v, 'is_string')) : [];
        };

        $fear = match ($single('new_things')) {
            'calm' => 1, 'wary' => 4, 'hides' => 7, 'panics' => 10, default => 4,
        };
        if ($single('temperament') === 'shy') {
            $fear += 2;
        }
        if (in_array($single('handling'), ['avoids', 'defensive'], true)) {
            $fear += 1;
        }
        if (in_array('stress', $multi('concerns'), true)) {
            $fear += 1;
        }
        if (array_intersect(['hiding', 'chasing', 'blocked_resources'], $multi('companion_stress')) !== []) {
            $fear += 1;
        }

        $sociability = match ($single('handling')) {
            'loves' => 9, 'tolerates' => 5, 'avoids' => 2, 'defensive' => 1, default => 5,
        };
        if ($single('temperament') === 'curious') {
            $sociability += 1;
        }
        if ($multi('companions') !== [] && !in_array('alone', $multi('companions'), true)) {
            $sociability += 1;
        }
        if (array_intersect(['hiding', 'rough_touch'], $multi('companion_stress')) !== []) {
            $sociability -= 2;
        }

        $energy = match ($single('temperament')) {
            'energetic' => 9, 'curious' => 6, 'calm' => 3, 'shy' => 4, default => 5,
        };
        if ($single('age') === 'kitten') {
            $energy += 2;
        }
        if ($single('age') === 'senior') {
            $energy -= 2;
        }

        $concerns = $multi('concerns');
        $problemFlags = array_values(array_filter($concerns, static fn (string $c): bool => $c !== 'none'));
        if (in_array('aggression', $problemFlags, true)) {
            $problemFlags = array_values(array_unique([...$problemFlags, 'play_biting']));
        }

        $handlingSensitivity = match ($single('handling')) {
            'loves' => 1, 'tolerates' => 4, 'avoids' => 7, 'defensive' => 9, default => 5,
        };
        if (in_array('handling_aggression', $concerns, true)) {
            $handlingSensitivity += 2;
        }
        if (in_array($single('harness_level'), ['never_seen', 'sniffs'], true)) {
            $handlingSensitivity += 1;
        }

        $environmentStress = match ($single('new_things')) {
            'calm' => 1, 'wary' => 4, 'hides' => 7, 'panics' => 9, default => 4,
        };
        if (in_array($single('environment'), ['balcony', 'walks'], true)) {
            $environmentStress += 1;
        }
        $environmentStress += 2 * count(array_intersect(['chasing', 'hiding', 'rough_touch'], $multi('companion_stress')));
        if (in_array('stress', $concerns, true)) {
            $environmentStress += 1;
        }

        $resourceRisk = 0;
        if (in_array('litterbox', $concerns, true)) {
            $resourceRisk += 4;
        }
        if (in_array('blocked_resources', $multi('companion_stress'), true)) {
            $resourceRisk += 4;
        }
        if (array_intersect(['cat', 'dog', 'kids'], $multi('companions')) !== []) {
            $resourceRisk += 1;
        }
        if (array_intersect(['blood', 'straining', 'pain', 'sudden_change'], $multi('litter_red_flags')) !== []) {
            $resourceRisk += 2;
        }

        $trainingReadiness = 5;
        $trainingReadiness += $energy >= 7 ? 2 : 0;
        $trainingReadiness += $fear <= 3 ? 2 : ($fear >= 7 ? -2 : 0);
        $trainingReadiness += $sociability >= 7 ? 1 : ($sociability <= 3 ? -1 : 0);
        if ($single('new_things') === 'panics') {
            $trainingReadiness -= 2;
        }
        if ($single('age') === 'senior') {
            $trainingReadiness -= 1;
        }

        $medicalRedFlags = array_values(array_filter($multi('litter_red_flags'), static fn (string $c): bool => $c !== 'none'));
        $recommendedPace = $this->recommendedPace(
            $this->clamp($fear),
            $this->clamp($handlingSensitivity),
            $this->clamp($environmentStress),
            $this->clamp($trainingReadiness),
            $medicalRedFlags,
        );

        return [
            'fear_level' => $this->clamp($fear),
            'sociability' => $this->clamp($sociability),
            'energy' => $this->clamp($energy),
            'problem_flags' => $problemFlags,
            'age_stage' => $single('age'),
            'handling_sensitivity' => $this->clamp($handlingSensitivity),
            'environment_stress' => $this->clamp($environmentStress),
            'resource_risk' => $this->clamp($resourceRisk),
            'training_readiness' => $this->clamp($trainingReadiness),
            'medical_red_flags' => $medicalRedFlags,
            'recommended_pace' => $recommendedPace,
        ];
    }

    /**
     * Рекомендованные программы по целям/проблемам/среде, в порядке каталога.
     *
     * @param array<string, mixed> $answers
     * @return list<string>
     */
    public function recommend(array $answers): array
    {
        $multi = static function (string $key) use ($answers): array {
            $v = $answers[$key] ?? [];
            return is_array($v) ? array_values(array_filter($v, 'is_string')) : [];
        };
        $single = static fn (string $key): ?string => is_string($answers[$key] ?? null) ? $answers[$key] : null;
        $profile = $this->score($answers);
        $fear = (int) ($profile['fear_level'] ?? 5);
        $pace = is_string($profile['recommended_pace'] ?? null) ? $profile['recommended_pace'] : 'normal';
        $medicalRedFlags = is_array($profile['medical_red_flags'] ?? null) ? $profile['medical_red_flags'] : [];

        $goalToPrograms = [
            'walk' => ['harness_walk'],
            'travel' => ['carrier_friends'],
            'commands' => ['home_bond'],
            'routine' => ['daily_ritual'],
            'behavior' => ['home_bond', 'daily_ritual'],
            'litterbox' => ['litter_calm'],
            'health' => ['daily_ritual'],
        ];

        $wanted = [];
        $priority = [];
        $add = static function (string $code, int $score) use (&$wanted, &$priority): void {
            $wanted[$code] = true;
            $priority[$code] = max($priority[$code] ?? 0, $score);
        };
        foreach ($multi('goals') as $goal) {
            foreach ($goalToPrograms[$goal] ?? [] as $code) {
                $add($code, 40);
            }
        }

        // Среда с выходом наружу — добавляем именно выгул, не переноску.
        if (in_array($single('environment'), ['walks', 'balcony'], true)) {
            $add('harness_walk', 30);
        }
        if (in_array('litterbox', $multi('concerns'), true)) {
            $add('litter_calm', $medicalRedFlags !== [] ? 100 : 80);
        }
        if (in_array('scratching', $multi('concerns'), true)) {
            $add('scratch_redirect', 75);
        }
        if (array_intersect(['aggression', 'play_biting', 'fear_aggression', 'handling_aggression', 'stress'], $multi('concerns')) !== []) {
            $add('home_bond', 70);
        }
        if (in_array('stress', $multi('concerns'), true)) {
            $add('daily_ritual', 65);
        }
        if (array_intersect(['cat', 'dog', 'kids'], $multi('companions')) !== []) {
            $add('home_bond', 55);
        }
        if (array_intersect(['chasing', 'hiding', 'blocked_resources', 'rough_touch'], $multi('companion_stress')) !== []) {
            $add('home_bond', 75);
            $add('daily_ritual', 45);
        }
        if (in_array($single('carrier_level'), ['afraid_seen', 'sniffs'], true) && in_array('travel', $multi('goals'), true)) {
            $add('carrier_friends', 80);
        }
        if (in_array($single('harness_level'), ['never_seen', 'sniffs', 'touch_ok'], true) && (in_array('walk', $multi('goals'), true) || in_array($single('environment'), ['walks', 'balcony'], true))) {
            $add('harness_walk', 80);
        }

        // Фоллбэк: мягкое начало, если ничего не выбрано.
        if ($wanted === []) {
            $add('daily_ritual', 30);
            $add('home_bond', 25);
        }

        // Упорядочиваем по порядку каталога и валидируем существование.
        $catalogOrder = [];
        foreach ($this->programs->programs() as $program) {
            $catalogOrder[$program->code] = $program->order;
        }
        $ordered = array_values(array_filter(array_keys($wanted), static fn (string $code): bool => isset($catalogOrder[$code])));
        usort($ordered, static function (string $a, string $b) use ($priority, $catalogOrder): int {
            $byPriority = ($priority[$b] ?? 0) <=> ($priority[$a] ?? 0);
            return $byPriority !== 0 ? $byPriority : (($catalogOrder[$a] ?? 999) <=> ($catalogOrder[$b] ?? 999));
        });

        $directConcern = array_intersect(['litterbox', 'scratching', 'aggression', 'play_biting', 'fear_aggression', 'handling_aggression'], $multi('concerns')) !== [];
        $directTravel = array_intersect(['walk', 'travel'], $multi('goals')) !== [];
        if (($fear >= 7 || $pace === 'slow') && !$directConcern && !$directTravel && in_array('daily_ritual', $ordered, true)) {
            $ordered = array_values(array_unique(['daily_ritual', ...$ordered]));
        }

        return $ordered;
    }

    /**
     * Сохраняет ответы, вычисляет профиль/рекомендации, авто-подключает ведущую
     * программу. Идемпотентно по pet_id (повторный submit обновляет).
     *
     * @param array<string, mixed> $answers
     * @return array<string, mixed>
     */
    public function submit(int $petId, array $answers): array
    {
        $profile = $this->score($answers);
        $recommended = $this->recommend($answers);

        $payload = [
            'pet_id' => $petId,
            'answers' => $answers,
            'derived_profile' => $profile,
            'recommended_program_codes' => $recommended,
            'updated_at' => Carbon::now()->toIso8601String(),
        ];

        $existing = $this->record($petId);
        if ($existing === null) {
            $this->records->create(PurrQuestContent::DEF_ASSESSMENT, $payload);
            // Стартовые точки метрик (видимый результат отсчитывается от baseline).
            $fear = (int) ($profile['fear_level'] ?? 5);
            $handlingSensitivity = (int) ($profile['handling_sensitivity'] ?? 5);
            $environmentStress = (int) ($profile['environment_stress'] ?? 5);
            $resourceRisk = (int) ($profile['resource_risk'] ?? 5);
            $trainingReadiness = (int) ($profile['training_readiness'] ?? 5);
            $this->metrics->record($petId, 'stress_tolerance', 10 - $fear, 'assessment');
            $this->metrics->record($petId, 'carrier_calmness', 10 - $fear, 'assessment');
            $this->metrics->record($petId, 'sociability', (int) ($profile['sociability'] ?? 5), 'assessment');
            $concerns = is_array($answers['concerns'] ?? null) ? array_values(array_filter($answers['concerns'], 'is_string')) : [];
            $goals = is_array($answers['goals'] ?? null) ? array_values(array_filter($answers['goals'], 'is_string')) : [];
            if (in_array('litterbox', $concerns, true) || in_array('litterbox', $goals, true)) {
                $this->metrics->record($petId, 'litter_calm', 10 - $resourceRisk, 'assessment');
            }
            if (in_array('scratching', $concerns, true)) {
                $this->metrics->record($petId, 'scratch_redirect', 5, 'assessment');
            }
            if (in_array('walk', $goals, true)) {
                $this->metrics->record($petId, 'harness_confidence', 10 - max($fear, $handlingSensitivity), 'assessment');
            }
            if (in_array('travel', $goals, true)) {
                $this->metrics->record($petId, 'carrier_calmness', 10 - max($fear, $environmentStress), 'assessment');
            }
            if (array_intersect(['aggression', 'play_biting', 'fear_aggression', 'handling_aggression', 'scratching', 'stress'], $concerns) !== []) {
                $this->metrics->record($petId, 'home_rules_consistency', max(0, min(10, $trainingReadiness)), 'assessment');
            }
        } else {
            $this->records->update($existing->id, $payload);
        }

        // Ведущая программа подключается автоматически (идемпотентно).
        $lead = $recommended[0] ?? null;
        $leadEnrollment = $lead !== null ? $this->enrollment->enroll($petId, $lead) : null;
        if (in_array('daily_ritual', $recommended, true)) {
            $this->enrollment->enroll($petId, 'daily_ritual');
        }

        return $this->present($petId, $profile, $recommended, $lead, $leadEnrollment, $answers);
    }

    /** Текущий ассессмент питомца (или null, если не пройден). */
    public function forPet(int $petId): ?array
    {
        $record = $this->record($petId);
        if ($record === null) {
            return null;
        }

        $profile = is_array($record->get('derived_profile')) ? $record->get('derived_profile') : [];
        $recommended = array_values(array_filter($record->array('recommended_program_codes'), 'is_string'));
        $answers = is_array($record->get('answers')) ? $record->get('answers') : [];

        return $this->present($petId, $profile, $recommended, $recommended[0] ?? null, null, $answers);
    }

    public function hasAssessment(int $petId): bool
    {
        return $this->record($petId) !== null;
    }

    private function record(int $petId): ?PluginRecord
    {
        return $this->records->query(PurrQuestContent::DEF_ASSESSMENT)->where('pet_id', $petId)->first();
    }

    /**
     * Сборка ответа: профиль + рекомендованные программы (сводки) + ведущая.
     *
     * @param array<string, mixed> $profile
     * @param list<string> $recommended
     * @return array<string, mixed>
     */
    private function present(int $petId, array $profile, array $recommended, ?string $leadCode, ?array $leadEnrollment, array $answers = []): array
    {
        $programs = [];
        foreach ($recommended as $code) {
            $program = $this->programs->findProgram($code);
            if ($program !== null) {
                $programs[] = [
                    ...$program->toSummaryArray(),
                    'isLead' => $code === $leadCode,
                    'motivation' => $this->motivation($code, $profile),
                    'pathPreview' => array_map(static fn ($stage): array => [
                        'code' => $stage->code,
                        'title' => $stage->title,
                        'description' => $stage->description,
                        'blocksCount' => count($stage->blocks),
                    ], $this->programs->stagesFor($code)),
                ];
            }
        }

        return [
            'petId' => $petId,
            'derivedProfile' => $profile,
            'recommendedPrograms' => $programs,
            'leadProgramCode' => $leadCode,
            'leadEnrollment' => $leadEnrollment,
            'guidance' => $this->guidance($profile, $answers, $recommended),
        ];
    }

    private function clamp(int $value): int
    {
        return max(0, min(10, $value));
    }

    private function recommendedPace(int $fear, int $handlingSensitivity, int $environmentStress, int $trainingReadiness, array $medicalRedFlags): string
    {
        if ($medicalRedFlags !== [] || $fear >= 7 || $handlingSensitivity >= 8 || $environmentStress >= 8 || $trainingReadiness <= 3) {
            return 'slow';
        }
        if ($fear <= 3 && $handlingSensitivity <= 4 && $environmentStress <= 4 && $trainingReadiness >= 7) {
            return 'active';
        }

        return 'normal';
    }

    /**
     * @param array<string, mixed> $profile
     * @param array<string, mixed> $answers
     * @param list<string> $recommended
     * @return array{pace: string, paceLabel: string, nextStep: string, warnings: list<string>, coverageNotes: list<string>}
     */
    private function guidance(array $profile, array $answers, array $recommended): array
    {
        $multi = static function (string $key) use ($answers): array {
            $v = $answers[$key] ?? [];
            return is_array($v) ? array_values(array_filter($v, 'is_string')) : [];
        };
        $pace = is_string($profile['recommended_pace'] ?? null) ? $profile['recommended_pace'] : 'normal';
        $paceLabel = match ($pace) {
            'slow' => 'медленный темп',
            'active' => 'активный темп',
            default => 'обычный темп',
        };

        $warnings = [];
        $redFlags = is_array($profile['medical_red_flags'] ?? null) ? $profile['medical_red_flags'] : [];
        if ($redFlags !== []) {
            $warnings[] = 'Есть признаки, при которых тренировки не заменяют ветеринара: боль, кровь, частые безрезультатные попытки или резкое изменение лотка.';
        }
        if ((int) ($profile['fear_level'] ?? 0) >= 8) {
            $warnings[] = 'Питомец сильно настораживается к новому — начинайте с коротких сессий и заканчивайте до тревоги.';
        }

        $coverageNotes = [];
        if (in_array('commands', $multi('goals'), true)) {
            $coverageNotes[] = 'Цель «команды» пока покрывается через мягкий стоп-сигнал и семейные правила; отдельный курс маркер-тренинга стоит добавить позже.';
        }
        if (in_array('health', $multi('goals'), true)) {
            $coverageNotes[] = 'Цель «здоровье» сейчас поддержана наблюдениями и ритуалом, но медицинские симптомы всегда требуют специалиста.';
        }

        $lead = $recommended[0] ?? null;
        $nextStep = match ($lead) {
            'litter_calm' => 'Начните с карты лотка и проверки красных флагов.',
            'scratch_redirect' => 'Начните с наблюдения: где, когда и какую поверхность выбирает кот.',
            'harness_walk' => 'Начните со шлейки как предмета, без примерки и выхода.',
            'carrier_friends' => 'Начните с переноски как мебели дома, без закрытой дверцы.',
            'home_bond' => 'Начните с одного семейного правила и одной спокойной стоп-фразы.',
            'daily_ritual' => 'Начните с короткого предсказуемого контакта без удержания.',
            default => 'Откройте ведущую программу и сделайте первый самый простой шаг.',
        };

        return [
            'pace' => $pace,
            'paceLabel' => $paceLabel,
            'nextStep' => $nextStep,
            'warnings' => $warnings,
            'coverageNotes' => $coverageNotes,
        ];
    }

    /** @param array<string, mixed> $profile */
    private function motivation(string $programCode, array $profile): string
    {
        $fear = (int) ($profile['fear_level'] ?? 5);
        $flags = is_array($profile['problem_flags'] ?? null) ? $profile['problem_flags'] : [];

        return match ($programCode) {
            'carrier_friends' => $fear >= 6
                ? 'Рекомендуем начать с переноски: у питомца заметна настороженность к новому, а переноска станет безопасным укрытием.'
                : 'Переноска полезна как базовый навык для поездок и визитов без аврала.',
            'home_bond' => $flags !== []
                ? 'Эта программа переводит расплывчатые правила дома в один спокойный сценарий для всей семьи.'
                : 'Подойдёт для укрепления связи и понятных домашних границ без давления.',
            'daily_ritual' => 'Короткая ежедневная привычка поддержит серию и даст стабильную точку контакта с питомцем.',
            'litter_calm' => 'Начинаем с безопасной среды и наблюдений: лоточные проблемы важно разбирать без наказаний и с учётом медицинских красных флагов.',
            'scratch_redirect' => 'Царапанье — нормальная потребность. Эта программа поможет сделать когтеточку понятнее и привлекательнее дивана.',
            'harness_walk' => $fear >= 6
                ? 'Для выгула начнём очень медленно: сначала шлейка как предмет, потом касания и только затем порог.'
                : 'Подойдёт для спокойного знакомства со шлейкой и первыми шагами без рывков.',
            default => 'Подходит по ответам ассессмента и текущим целям питомца.',
        };
    }
}
