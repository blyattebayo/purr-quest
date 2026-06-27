<?php

declare(strict_types=1);

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Plugins\PurrQuest\Session\SessionAttemptService;

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

beforeEach(function (): void {
    PurrQuestContent::seedDefinitions($this->app->make(DefinitionSeeder::class), $this->app->make(\Polymorph\PluginSdk\Validation\ValidationConstraints::class));
    $this->app->make(PurrQuestContent::class)->seedContent();

    $user = $this->actingAs(1);
    $this->uid = (int) $user->id;
    $this->pet = $this->app->make(PetService::class)->create($this->uid, ['name' => 'Milo']);
});

it('counts drill mastery by unique calm days and advances the course stage', function (): void {
    $programs = $this->app->make(ProgramService::class);
    $enrollment = $this->app->make(EnrollmentService::class);
    $records = $this->app->make(RecordStore::class);

    $enrollment->enroll($this->pet->id, 'carrier_friends');
    $stage = $programs->stagesFor('carrier_friends')[0];
    $drill = $stage->drillBlocks()[0];
    $blockCode = (string) $drill['code'];

    foreach (['2026-06-01', '2026-06-01', '2026-06-02'] as $i => $day) {
        $records->create(PurrQuestContent::DEF_ATTEMPTS, [
            'pet_id' => $this->pet->id,
            'program_code' => 'carrier_friends',
            'stage_code' => $stage->code,
            'block_code' => $blockCode,
            'status' => SessionAttemptService::STATUS_COMPLETED,
            'difficulty' => 'easy',
            'base_xp' => 16,
            'result' => SessionAttemptService::STATUS_COMPLETED,
            'outcome' => 'calm',
            'reps_done' => 1,
            'awarded_xp' => 16,
            'journal_note' => null,
            'day' => $day,
            'started_at' => Carbon::parse($day)->toIso8601String(),
            'finished_at' => Carbon::parse($day)->addMinutes($i + 1)->toIso8601String(),
        ]);
    }

    expect($this->app->make(SessionAttemptService::class)->calmMasteryDays($this->pet->id, 'carrier_friends', $stage->code, $blockCode))->toBe(2)
        ->and($enrollment->recordDrillCompletion($this->pet->id, 'carrier_friends', $stage->code, $blockCode, 'calm'))->toBe([]);

    $records->create(PurrQuestContent::DEF_ATTEMPTS, [
        'pet_id' => $this->pet->id,
        'program_code' => 'carrier_friends',
        'stage_code' => $stage->code,
        'block_code' => $blockCode,
        'status' => SessionAttemptService::STATUS_COMPLETED,
        'difficulty' => 'easy',
        'base_xp' => 16,
        'result' => SessionAttemptService::STATUS_COMPLETED,
        'outcome' => 'calm',
        'reps_done' => 1,
        'awarded_xp' => 16,
        'journal_note' => null,
        'day' => '2026-06-03',
        'started_at' => Carbon::parse('2026-06-03')->toIso8601String(),
        'finished_at' => Carbon::parse('2026-06-03')->addMinute()->toIso8601String(),
    ]);

    $events = $enrollment->recordDrillCompletion($this->pet->id, 'carrier_friends', $stage->code, $blockCode, 'calm');
    $progress = $enrollment->progressFor($this->pet->id, 'carrier_friends');

    expect($events[0]['type'])->toBe('stage')
        ->and($progress['enrollment']['currentStageCode'])->toBe('carrier_door')
        ->and($progress['stages'][0]['graduated'])->toBeTrue();
});