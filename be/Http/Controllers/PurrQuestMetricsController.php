<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Assessment\AssessmentService;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Metrics\MetricsService;
use Plugins\PurrQuest\Pets\Pet;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Plugins\PurrQuest\Session\Attempt;
use Plugins\PurrQuest\Session\SessionAttemptService;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Ф4 «Видимый результат»: поведенческие метрики питомца, ручная отметка и
 * сводный отчёт для ветеринара/зоопсихолога. Владение питомцем — по user_id.
 */
final class PurrQuestMetricsController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly PetService $pets,
        private readonly MetricsService $metrics,
        private readonly SessionAttemptService $attempts,
        private readonly EnrollmentService $enrollment,
        private readonly ProgramService $programs,
        private readonly AssessmentService $assessment,
    ) {
    }

    /** Метрики питомца: каталог + сводка серий. */
    public function index(int $pet): JsonResponse
    {
        $this->ownedPet($pet);

        return PluginResponse::json(['data' => [
            'catalog' => $this->catalog(),
            'metrics' => $this->metrics->summary($pet),
        ]]);
    }

    /** Ручная отметка метрики (вода и т.п.). */
    public function store(Request $request, int $pet): JsonResponse
    {
        $this->ownedPet($pet);

        $validated = $request->validate([
            'metricCode' => ['required', 'string', 'in:' . implode(',', array_keys(MetricsService::CATALOG))],
            'value' => ['required', 'integer', 'min:0', 'max:10'],
        ]);

        $this->metrics->record($pet, $validated['metricCode'], (int) $validated['value'], 'manual');

        return PluginResponse::json(['data' => [
            'catalog' => $this->catalog(),
            'metrics' => $this->metrics->summary($pet),
        ]], 201);
    }

    /** Сводный отчёт для специалиста (профиль, динамика, программы, инциденты). */
    public function report(int $pet): JsonResponse
    {
        $petModel = $this->ownedPet($pet);
        $actor = $this->currentUser->requireUser();

        $assessment = $this->assessment->forPet($pet);
        $recent = $this->attempts->recentForPet($actor->id, $pet, 15);

        $attempts = array_map(function (Attempt $a): array {
            $found = $this->programs->findBlock($a->programCode, $a->stageCode, $a->blockCode);
            $block = is_array($found['block'] ?? null) ? $found['block'] : [];

            return [
                'sessionTitle' => is_string($block['title'] ?? null) ? $block['title'] : $a->blockCode,
                'outcome' => $a->outcome,
                'result' => $a->result,
                'finishedAt' => $a->finishedAt,
                'note' => $a->journalNote,
            ];
        }, $recent);

        // Простой паттерн: сколько недавних попыток с тревожным исходом.
        $stressed = count(array_filter($recent, static fn (Attempt $a): bool => in_array($a->outcome, ['refused', 'stressed'], true)));

        $programs = array_map(function (array $enr) use ($pet): array {
            $prog = $this->enrollment->programProgress($pet, $enr['programCode']);
            $program = $this->programs->findProgram($enr['programCode']);

            return [
                'title' => $program?->title ?? $enr['programCode'],
                'status' => $enr['status'],
                'stagesTotal' => $prog['stagesTotal'],
                'stagesGraduated' => $prog['stagesGraduated'],
                'stageNumber' => $prog['stageNumber'],
            ];
        }, $this->withPetId($pet, $this->enrollment->enrollmentsForPet($pet)));

        return PluginResponse::json(['data' => [
            'pet' => $petModel->toDto(),
            'generatedAt' => Carbon::now()->toIso8601String(),
            'derivedProfile' => $assessment['derivedProfile'] ?? null,
            'metrics' => $this->metrics->summary($pet),
            'programs' => $programs,
            'recentAttempts' => $attempts,
            'stressedRecent' => $stressed,
        ]]);
    }

    /** @return list<array<string, mixed>> каталог метрик с кодами */
    private function catalog(): array
    {
        $out = [];
        foreach (MetricsService::CATALOG as $code => $meta) {
            $out[] = ['code' => $code, ...$meta];
        }

        return $out;
    }

    /**
     * progressFor требует petId — прокидываем его в каждую запись.
     *
     * @param list<array<string, mixed>> $enrollments
     * @return list<array<string, mixed>>
     */
    private function withPetId(int $petId, array $enrollments): array
    {
        return array_map(static fn (array $e): array => [...$e, 'petId' => $petId], $enrollments);
    }

    private function ownedPet(int $petId): Pet
    {
        $actor = $this->currentUser->requireUser();
        $pet = $this->pets->ownedOrNull($actor->id, $petId);
        if ($pet === null) {
            throw new NotFoundHttpException("Pet '{$petId}' not found.");
        }

        return $pet;
    }
}
