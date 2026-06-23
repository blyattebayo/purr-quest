<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Session\Attempt;
use Plugins\PurrQuest\Session\SessionAttemptService;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final class PurrQuestJournalController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly PetService $pets,
        private readonly ProgramService $programs,
        private readonly SessionAttemptService $attempts,
    ) {
    }

    public function activePetHistory(): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $petId = $this->pets->activePet($actor->id)?->id;

        return PluginResponse::json(['data' => $petId === null ? [] : $this->history($actor->id, $petId)]);
    }

    public function petHistory(int $pet): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        if ($this->pets->ownedOrNull($actor->id, $pet) === null) {
            throw new NotFoundHttpException("Pet '{$pet}' not found.");
        }

        return PluginResponse::json(['data' => $this->history($actor->id, $pet)]);
    }

    public function updateNote(Request $request, int $attempt): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $model = $this->attempts->ownedOrNull($actor->id, $attempt);
        if ($model === null) {
            throw new NotFoundHttpException("Attempt '{$attempt}' not found.");
        }

        $validated = $request->validate([
            'journalNote' => ['nullable', 'string', 'max:2000'],
        ]);

        $note = trim((string) ($validated['journalNote'] ?? '')) ?: null;
        $updated = $this->attempts->updateNote($model, $note);

        return PluginResponse::json(['data' => $this->toHistoryDto($updated)]);
    }

    /** @return list<array<string, mixed>> */
    private function history(int $userId, int $petId, int $limit = 10): array
    {
        return array_map(
            fn (Attempt $attempt): array => $this->toHistoryDto($attempt),
            $this->attempts->recentForPet($userId, $petId, $limit),
        );
    }

    /** @return array<string, mixed> */
    private function toHistoryDto(Attempt $attempt): array
    {
        $found = $this->programs->findBlock($attempt->programCode, $attempt->stageCode, $attempt->blockCode);
        $block = is_array($found['block'] ?? null) ? $found['block'] : [];

        return [
            ...$attempt->toDto(),
            'petId' => $attempt->petId,
            'sessionTitle' => is_string($block['title'] ?? null) ? $block['title'] : $attempt->blockCode,
        ];
    }
}
