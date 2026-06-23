<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Assessment\AssessmentService;
use Plugins\PurrQuest\Pets\PetService;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Онбординг-ассессмент питомца (Ф3): опросник, текущий результат и отправка
 * ответов с авто-подключением ведущей программы. Владение питомцем — по user_id.
 */
final class PurrQuestAssessmentController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly AssessmentService $assessment,
        private readonly PetService $pets,
    ) {
    }

    /** Опросник (вопросы + варианты). */
    public function questions(): JsonResponse
    {
        return PluginResponse::json(['data' => $this->assessment->questions()]);
    }

    /** Текущий ассессмент питомца (или null). */
    public function show(int $pet): JsonResponse
    {
        $this->ownedPet($pet);

        return PluginResponse::json(['data' => $this->assessment->forPet($pet)]);
    }

    /** Отправка ответов → профиль, рекомендации, авто-энролл ведущей программы. */
    public function store(Request $request, int $pet): JsonResponse
    {
        $this->ownedPet($pet);

        $validated = $request->validate([
            'answers' => ['required', 'array'],
        ]);

        /** @var array<string, mixed> $answers */
        $answers = $validated['answers'];
        $result = $this->assessment->submit($pet, $answers);

        return PluginResponse::json(['data' => $result], 201);
    }

    private function ownedPet(int $petId): void
    {
        $actor = $this->currentUser->requireUser();
        if ($this->pets->ownedOrNull($actor->id, $petId) === null) {
            throw new NotFoundHttpException("Pet '{$petId}' not found.");
        }
    }
}
