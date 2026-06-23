<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Polymorph\PluginSdk\Http\PluginResponse;
use Polymorph\PluginSdk\Identity\CurrentUser;
use Plugins\PurrQuest\Achievements\AchievementService;
use Plugins\PurrQuest\Pets\PetService;

final class PurrQuestAchievementController
{
    public function __construct(
        private readonly CurrentUser $currentUser,
        private readonly AchievementService $achievements,
        private readonly PetService $pets,
    ) {
    }

    /** Альбом стикеров активного питомца. */
    public function index(): JsonResponse
    {
        $actor = $this->currentUser->requireUser();
        $petId = $this->pets->activePet($actor->id)?->id;

        return PluginResponse::json(['data' => $this->achievements->album($petId)]);
    }
}
