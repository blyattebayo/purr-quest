<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Assessment\AssessmentService;
use Plugins\PurrQuest\Pets\Pet;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Plugins\PurrQuest\Progression\ProgressionService;

/**
 * Единая точка старта приложения v2: пользователь, питомцы, прогресс активного
 * питомца, одно следующее действие курса и фоновые привычки.
 */
final class PurrQuestBootstrapController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly ProgressionService $progression,
        private readonly PetService $pets,
        private readonly EnrollmentService $enrollment,
        private readonly AssessmentService $assessment,
    ) {
    }

    public function index(): JsonResponse
    {
        $actor = $this->currentUser->requireUser();

        $pets = array_map(static fn (Pet $p): array => $p->toDto(), $this->pets->forUser($actor->id));
        $activePet = $this->pets->activePet($actor->id);
        $activePetId = $activePet?->id;

        $summary = $this->progression->summary($activePetId);

        return PluginResponse::json([
            'data' => [
                'user' => [
                    'id' => $actor->id,
                    'email' => $actor->email,
                    'name' => $actor->name,
                ],
                'pets' => $pets,
                'activePetId' => $activePetId,
                'plan' => $this->plan($activePetId),
                'habits' => $this->habits($activePetId),
                'needsAssessment' => $activePetId !== null && !$this->assessment->hasAssessment($activePetId),
                'progression' => $summary,
                'featureFlags' => [
                    // CMS-админка отложена — управление контентом через seed-код.
                    'canManageContent' => false,
                ],
            ],
        ]);
    }

    /**
     * «План питомца» для Home: ведущая активная программа + следующий шаг.
     * nextQuestCode резолвится в сводку сессии.
     *
     * @return array<string, mixed>|null
     */
    private function plan(?int $petId): ?array
    {
        if ($petId === null) {
            return null;
        }

        $plan = $this->enrollment->activePlan($petId);
        if ($plan === null) {
            return null;
        }

        return $plan;
    }

    /** @return list<array<string, mixed>> */
    private function habits(?int $petId): array
    {
        if ($petId === null) {
            return [];
        }

        return $this->enrollment->habitCards($petId);
    }
}
