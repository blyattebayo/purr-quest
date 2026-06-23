<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Content\Achievement;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Session\AdaptationService;
use Plugins\PurrQuest\Session\Attempt;
use Plugins\PurrQuest\Session\QuestNotAvailableException;
use Plugins\PurrQuest\Session\SessionAttemptService;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final class PurrQuestAttemptController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly SessionAttemptService $attempts,
        private readonly PetService $pets,
        private readonly AdaptationService $adaptation,
    ) {
    }

    /** Старт drill-блока (привязывается к активному питомцу). */
    public function store(Request $request): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $validated = $request->validate([
            'programCode' => ['required', 'string'],
            'stageCode' => ['required', 'string'],
            'blockCode' => ['required', 'string'],
        ]);
        $petId = $this->pets->activePet($actor->id)?->id;

        try {
            $attempt = $this->attempts->start(
                $actor->id,
                $validated['programCode'],
                $validated['stageCode'],
                $validated['blockCode'],
                $petId,
            );
        } catch (\InvalidArgumentException $e) {
            throw new NotFoundHttpException($e->getMessage());
        } catch (QuestNotAvailableException $e) {
            // Питомец не записан на программу или этап заблокирован → конфликт состояния.
            abort(409, $e->getMessage());
        }

        return PluginResponse::json(['data' => $attempt->toDto()], 201);
    }

    /** Текущее состояние квеста (для перезагрузки экрана). */
    public function show(int $attempt): JsonResponse
    {
        return PluginResponse::json(['data' => $this->ownedAttempt($attempt)->toDto()]);
    }

    /** Финиш квеста (идемпотентно). Принимает реакцию питомца (outcome) и/или явный result. */
    public function finish(Request $request, int $attempt): JsonResponse
    {
        $model = $this->ownedAttempt($attempt);
        $validated = $request->validate([
            'result' => ['nullable', 'string', 'in:completed,safeStop,safe_stop,failed'],
            'outcome' => ['nullable', 'string', 'in:calm,cautious,refused,stressed'],
            'repsDone' => ['nullable', 'integer', 'min:0', 'max:999'],
            'journalNote' => ['nullable', 'string', 'max:2000'],
        ]);

        // Нужен хотя бы один сигнал завершения: реакция питомца или явный результат.
        if (($validated['outcome'] ?? null) === null && ($validated['result'] ?? null) === null) {
            abort(422, 'Either "outcome" or "result" is required.');
        }

        $note = trim((string) ($validated['journalNote'] ?? '')) ?: null;

        $finished = $this->attempts->finish(
            $model,
            $validated['result'] ?? '',
            $validated['outcome'] ?? null,
            isset($validated['repsDone']) ? (int) $validated['repsDone'] : null,
            $note,
        );
        $attempt = $finished['attempt'];

        // Адаптивная подсказка на следующий раз (только при наличии питомца).
        $coaching = $attempt->petId !== null
            ? $this->adaptation->recommend($attempt->petId, $attempt->programCode, $attempt->stageCode, $attempt->blockCode)
            : null;

        return PluginResponse::json(['data' => [
            'result' => $attempt->result,
            'xp' => $attempt->awardedXp,
            'outcome' => $attempt->outcome,
            'coaching' => $coaching,
            'masteredDrill' => $finished['masteredDrill'],
            'graduated' => $finished['graduated'],
            'unlocked' => array_map(static fn (Achievement $a): array => [
                'code' => $a->code,
                'title' => $a->title,
                'emoji' => $a->emoji,
            ], $finished['unlocked']),
            'attempt' => $attempt->toDto(),
        ]]);
    }

    /** Загружает квест, проверяя владение текущим пользователем. */
    private function ownedAttempt(int $attemptId): Attempt
    {
        $actor = $this->currentUser->requireUser();
        $attempt = $this->attempts->ownedOrNull($actor->id, $attemptId);

        if ($attempt === null) {
            throw new NotFoundHttpException("Attempt '{$attemptId}' not found.");
        }

        return $attempt;
    }
}
