<?php

declare(strict_types=1);

use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Progression\LevelCurve;
use Plugins\PurrQuest\Session\RewardCalculator;
use Plugins\PurrQuest\Session\SessionAttemptService;

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

it('calculates rewards with safe stop as meaningful progress', function (): void {
    $calculator = new RewardCalculator();

    expect($calculator->xp(20, 'easy', SessionAttemptService::STATUS_COMPLETED))->toBe(20)
        ->and($calculator->xp(20, 'medium', SessionAttemptService::STATUS_COMPLETED))->toBe(25)
        ->and($calculator->xp(20, 'hard', SessionAttemptService::STATUS_SAFE_STOP))->toBe(18)
        ->and($calculator->xp(20, 'easy', SessionAttemptService::STATUS_FAILED))->toBe(0);
});

it('keeps level curve deterministic around boundaries', function (): void {
    $curve = new LevelCurve();

    expect($curve->cumulativeForLevel(1))->toBe(0)
        ->and($curve->cumulativeForLevel(2))->toBe(100)
        ->and($curve->cumulativeForLevel(3))->toBe(250)
        ->and($curve->levelForXp(99))->toBe(1)
        ->and($curve->levelForXp(100))->toBe(2)
        ->and($curve->levelForXp(250))->toBe(3);
});

it('archives active pet and activates the next visible pet', function (): void {
    // ╨Я╨╕╤В╨╛╨╝╤Ж╤Л ╤В╨╡╨┐╨╡╤А╤М ╨╢╨╕╨▓╤Г╤В ╨▓ ╨┐╨╗╨░╤В╤Д╨╛╤А╨╝╨╡ ╨┤╨░╨╜╨╜╤Л╤Е ╤П╨┤╤А╨░ (definition purr_quest.pets);
    // ╨▓╨╗╨░╨┤╨╡╨╗╨╡╤Ж = author ╨╖╨░╨┐╨╕╤Б╨╕, ╨┐╨╛╤Н╤В╨╛╨╝╤Г ╨┤╨╡╨╣╤Б╤В╨▓╤Г╨╡╨╝ ╨╛╤В ╨╗╨╕╤Ж╨░ ╨┐╨╛╨╗╤М╨╖╨╛╨▓╨░╤В╨╡╨╗╤П.
    PurrQuestContent::seedDefinitions($this->app->make(DefinitionSeeder::class), $this->app->make(\Polymorph\PluginSdk\Validation\ValidationConstraints::class));
    $user = $this->actingAs(1);
    $uid = (int) $user->id;

    $pets = $this->app->make(PetService::class);
    $first = $pets->create($uid, ['name' => 'Milo']);
    $second = $pets->create($uid, ['name' => 'Luna']);

    expect($first->isActive)->toBeTrue()
        ->and($second->isActive)->toBeFalse();

    $pets->delete($uid, $first);

    $visible = $pets->forUser($uid);
    expect($visible)->toHaveCount(1)
        ->and($visible[0]->id)->toBe($second->id)
        ->and($pets->activePet($uid)?->id)->toBe($second->id)
        ->and($pets->ownedOrNull($uid, $first->id))->toBeNull();
});