<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Progression\ProgressionService;

final class PurrQuestProgressionController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly ProgressionService $progression,
        private readonly PetService $pets,
    ) {
    }

    /** Прогресс активного питомца. */
    public function index(): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $petId = $this->pets->activePet($actor->id)?->id;

        return PluginResponse::json(['data' => $this->progression->summary($petId)]);
    }
}
