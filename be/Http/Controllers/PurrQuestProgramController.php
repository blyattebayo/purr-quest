<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Assessment\AssessmentService;
use Plugins\PurrQuest\Content\Program;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Каталог программ и их прохождение активным питомцем (Ф2). Запись и прогресс —
 * per-pet; активный питомец резолвится по текущему пользователю.
 */
final class PurrQuestProgramController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly ProgramService $programs,
        private readonly EnrollmentService $enrollment,
        private readonly PetService $pets,
        private readonly AssessmentService $assessment,
    ) {
    }

    /** Список программ со сводкой записи активного питомца. */
    public function index(): JsonResponse
    {
        $petId = $this->activePetId();

        $data = array_map(function (Program $program) use ($petId): array {
            return [...$program->toSummaryArray(), ...$this->enrollmentSummary($petId, $program->code)];
        }, $this->programs->programs());

        return PluginResponse::json(['data' => $data]);
    }

    /** Детали программы: этапы с квестами, замками и прогрессом активного питомца. */
    public function show(string $program): JsonResponse
    {
        $model = $this->programs->findProgram($program);
        if ($model === null) {
            throw new NotFoundHttpException("Program '{$program}' not found.");
        }

        $petId = $this->activePetId();
        $progress = $petId !== null
            ? $this->enrollment->progressFor($petId, $model->code)
            : ['enrollment' => null, 'stages' => $this->stagesWithoutPet($model->code)];

        return PluginResponse::json(['data' => [
            ...$model->toArray(),
            'enrollment' => $progress['enrollment'],
            'stages' => $progress['stages'],
        ]]);
    }

    /** Записать активного питомца на программу (идемпотентно). */
    public function enroll(string $program): JsonResponse
    {
        $model = $this->programs->findProgram($program);
        if ($model === null) {
            throw new NotFoundHttpException("Program '{$program}' not found.");
        }

        $petId = $this->activePetId();
        if ($petId === null) {
            abort(422, 'No active pet to enroll.');
        }
        // Программа доступна только после ассессмента (знакомства с котом).
        if (!$this->assessment->hasAssessment($petId)) {
            abort(422, 'Assessment required before enrolling.');
        }

        $enrollment = $this->enrollment->enroll($petId, $model->code);

        return PluginResponse::json(['data' => $enrollment], 201);
    }

    private function activePetId(): ?int
    {
        $actor = $this->currentUser->requireUser();

        return $this->pets->activePet($actor->id)?->id;
    }

    /** @return array<string, mixed> */
    private function enrollmentSummary(?int $petId, string $programCode): array
    {
        if ($petId === null) {
            return ['enrollment' => null, 'stagesTotal' => count($this->programs->stagesFor($programCode)), 'stagesGraduated' => 0, 'stageNumber' => 0, 'progressPct' => 0];
        }

        $progress = $this->enrollment->progressFor($petId, $programCode);
        $prog = $this->enrollment->programProgress($petId, $programCode);

        return [
            'enrollment' => $progress['enrollment'],
            'stagesTotal' => $prog['stagesTotal'],
            'stagesGraduated' => $prog['stagesGraduated'],
            'stageNumber' => $prog['stageNumber'],
            'progressPct' => $prog['pct'],
        ];
    }

    /**
     * Этапы программы без питомца (всё заблокировано — нужна запись).
     *
     * @return list<array<string, mixed>>
     */
    private function stagesWithoutPet(string $programCode): array
    {
        return array_map(static fn ($stage): array => [
            'code' => $stage->code,
            'title' => $stage->title,
            'description' => $stage->description,
            'order' => $stage->order,
            'blocks' => array_map(static fn (array $block): array => [...$block, 'done' => false], $stage->blocks),
            'completedBlockCodes' => [],
            'graduated' => false,
            'locked' => true,
            'isCurrent' => false,
        ], $this->programs->stagesFor($programCode));
    }
}
