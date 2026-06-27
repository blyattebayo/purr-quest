<?php

declare(strict_types=1);

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Progression\ProgressionService;
use Plugins\PurrQuest\Session\SessionAttemptService;

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

beforeEach(function (): void {
    PurrQuestContent::seedDefinitions($this->app->make(DefinitionSeeder::class), $this->app->make(\Polymorph\PluginSdk\Validation\ValidationConstraints::class));
    $this->app->make(PurrQuestContent::class)->seedContent();

    $user = $this->actingAs(1);
    $this->uid = (int) $user->id;

    $this->pet = $this->app->make(PetService::class)->create($this->uid, ['name' => 'Milo']);
    $stage = $this->app->make(ProgramService::class)->stagesFor('carrier_friends')[0];
    $block = $stage->drillBlocks()[0];
    $this->programCode = 'carrier_friends';
    $this->stageCode = $stage->code;
    $this->blockCode = $block['code'];
});

it('starts an attempt on the core data platform', function (): void {
    $attempts = $this->app->make(SessionAttemptService::class);

    $attempt = $attempts->start($this->uid, $this->programCode, $this->stageCode, $this->blockCode, $this->pet->id);

    expect($attempt->id)->toBeGreaterThan(0)
        ->and($attempt->status)->toBe('running')
        ->and($attempt->programCode)->toBe($this->programCode)
        ->and($attempt->stageCode)->toBe($this->stageCode)
        ->and($attempt->blockCode)->toBe($this->blockCode)
        ->and($attempt->petId)->toBe($this->pet->id)
        ->and($attempt->isFinished())->toBeFalse();
});

it('finishes idempotently', function (): void {
    $attempts = $this->app->make(SessionAttemptService::class);
    $attempt = $attempts->start($this->uid, $this->programCode, $this->stageCode, $this->blockCode, $this->pet->id);

    // 'failed' ╨╜╨╡ ╤В╤А╨╛╨│╨░╨╡╤В ╨┐╤А╨╛╨│╤А╨╡╤Б╤Б╨╕╤О тАФ ╨╕╨╖╨╛╨╗╨╕╤А╤Г╨╡╨╝ ╨╕╨│╤А╨╛╨▓╨╛╨╣ ╤Ж╨╕╨║╨╗ ╨┐╨╛╨┐╤Л╤В╨║╨╕.
    $finished = $attempts->finish($attempt, 'failed')['attempt'];
    expect($finished->status)->toBe('failed')
        ->and($finished->awardedXp)->toBe(0)
        ->and($finished->isFinished())->toBeTrue();

    // ╨Я╨╛╨▓╤В╨╛╤А╨╜╤Л╨╣ finish ╨╜╨╕╤З╨╡╨│╨╛ ╨╜╨╡ ╨╝╨╡╨╜╤П╨╡╤В (╨╕╨┤╨╡╨╝╨┐╨╛╤В╨╡╨╜╤В╨╜╨╛╤Б╤В╤М).
    $again = $attempts->finish($finished, 'completed')['attempt'];
    expect($again->status)->toBe('failed')
        ->and($again->id)->toBe($finished->id);
});

it('scopes ownership of attempts', function (): void {
    $attempts = $this->app->make(SessionAttemptService::class);
    $attempt = $attempts->start($this->uid, $this->programCode, $this->stageCode, $this->blockCode, $this->pet->id);

    $other = 2;

    expect($attempts->ownedOrNull($this->uid, $attempt->id))->not->toBeNull()
        ->and($attempts->ownedOrNull($other, $attempt->id))->toBeNull()
        ->and($attempts->ownedOrNull($this->uid, 999999))->toBeNull();
});

it('runs the full finish flow end-to-end on the core platform', function (): void {
    $attempts = $this->app->make(SessionAttemptService::class);
    $attempt = $attempts->start($this->uid, $this->programCode, $this->stageCode, $this->blockCode, $this->pet->id);

    $outcome = $attempts->finish($attempt, 'completed', 'calm');

    expect($outcome['attempt']->status)->toBe('completed')
        ->and($outcome['attempt']->awardedXp)->toBeGreaterThan(0)
        // ╨Я╨╡╤А╨▓╤Л╨╣ ╨╖╨░╨▓╨╡╤А╤И╤С╨╜╨╜╤Л╨╣ drill тЖТ ╨░╤З╨╕╨▓╨║╨░ first_drill (total_completed >= 1).
        ->and($outcome['unlocked'])->not->toBeEmpty();

    $summary = $this->app->make(ProgressionService::class)->summary($this->pet->id);
    expect($summary['totalXp'])->toBeGreaterThan(0)
        ->and($summary['streakDays'])->toBe(1);
});

it('lists recent finished attempts and today completions', function (): void {
    $store = $this->app->make(RecordStore::class);
    // ╨Я╤А╤П╨╝╨╛ ╤Б╨╛╨╖╨┤╨░╤С╨╝ ╨╖╨░╨▓╨╡╤А╤И╤С╨╜╨╜╤Л╨╡ ╨╖╨░╨┐╨╕╤Б╨╕ (╨╝╨╕╨╜╤Г╤П progression), ╤З╤В╨╛╨▒╤Л ╨┐╤А╨╛╨▓╨╡╤А╨╕╤В╤М ╨╖╨░╨┐╤А╨╛╤Б╤Л.
    $store->create(PurrQuestContent::DEF_ATTEMPTS, [
        'pet_id' => $this->pet->id,
        'program_code' => $this->programCode,
        'stage_code' => $this->stageCode,
        'block_code' => $this->blockCode,
        'status' => 'completed', 'difficulty' => 'easy', 'base_xp' => 15,
        'result' => 'completed', 'awarded_xp' => 15, 'journal_note' => null,
        'outcome' => 'calm', 'reps_done' => 1, 'day' => Carbon::today()->toDateString(),
        'started_at' => Carbon::now()->subHour()->toIso8601String(),
        'finished_at' => Carbon::now()->toIso8601String(),
    ]);

    $attempts = $this->app->make(SessionAttemptService::class);

    $recent = $attempts->recentForPet($this->uid, $this->pet->id, 10);
    expect($recent)->toHaveCount(1)
        ->and($recent[0]->status)->toBe('completed');

    $done = $attempts->completedBlockCodesToday($this->pet->id, $this->programCode, $this->stageCode, [$this->blockCode]);
    expect($done)->toBe([$this->blockCode])
        ->and($attempts->calmMasteryDays($this->pet->id, $this->programCode, $this->stageCode, $this->blockCode))->toBe(1);
});