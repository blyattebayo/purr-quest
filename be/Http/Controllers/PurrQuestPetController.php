<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Achievements\AchievementService;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Pets\Pet;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Progression\ProgressionService;
use Plugins\PurrQuest\Session\Attempt;
use Plugins\PurrQuest\Session\SessionAttemptService;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final class PurrQuestPetController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly PetService $pets,
        private readonly ProgressionService $progression,
        private readonly AchievementService $achievements,
        private readonly ProgramService $programs,
        private readonly SessionAttemptService $attempts,
    ) {
    }

    public function index(): JsonResponse
    {
        $actor = $this->currentUser->requireUser();

        return PluginResponse::json([
            'data' => array_map(static fn (Pet $p): array => $p->toDto(), $this->pets->forUser($actor->id)),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $data = $this->validatePet($request, required: true);

        return PluginResponse::json(['data' => $this->pets->create($actor->id, $data)->toDto()], 201);
    }

    public function profile(int $pet): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $model = $this->owned($actor->id, $pet);

        return PluginResponse::json(['data' => [
            'pet' => $model->toDto(),
            'progression' => $this->progression->summary($model->id),
            'achievements' => $this->achievements->album($model->id),
            'recentAttempts' => $this->recentAttempts($actor->id, $model->id),
        ]]);
    }

    public function update(Request $request, int $pet): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $model = $this->owned($actor->id, $pet);
        $data = $this->validatePet($request, required: false);

        return PluginResponse::json(['data' => $this->pets->update($model, $data)->toDto()]);
    }

    public function activate(int $pet): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $model = $this->owned($actor->id, $pet);
        $activated = $this->pets->activate($actor->id, $model);

        return PluginResponse::json(['data' => $activated->toDto()]);
    }

    public function destroy(int $pet): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $model = $this->owned($actor->id, $pet);
        $this->pets->delete($actor->id, $model);

        return PluginResponse::json(['data' => ['archived' => true]]);
    }

    private function owned(int $userId, int $petId): Pet
    {
        $pet = $this->pets->ownedOrNull($userId, $petId);
        if ($pet === null) {
            throw new NotFoundHttpException("Pet '{$petId}' not found.");
        }

        return $pet;
    }

    /** @return list<array<string, mixed>> */
    private function recentAttempts(int $userId, int $petId): array
    {
        return array_map(function (Attempt $attempt): array {
            $found = $this->programs->findBlock($attempt->programCode, $attempt->stageCode, $attempt->blockCode);
            $block = is_array($found['block'] ?? null) ? $found['block'] : [];

            return [
                ...$attempt->toDto(),
                'petId' => $attempt->petId,
                'sessionTitle' => is_string($block['title'] ?? null) ? $block['title'] : $attempt->blockCode,
            ];
        }, $this->attempts->recentForPet($userId, $petId, 5));
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePet(Request $request, bool $required): array
    {
        $nameRule = $required ? ['required', 'string', 'max:60'] : ['sometimes', 'string', 'max:60'];

        return $request->validate([
            'name' => $nameRule,
            'avatar' => ['nullable', 'string', 'max:255'],
            'age' => ['nullable', 'string', 'max:40'],
            'personality' => ['nullable', 'array'],
            'personality.*' => ['string', 'max:40'],
            'goals' => ['nullable', 'array'],
            'goals.*' => ['string', 'max:60'],
        ]);
    }
}
