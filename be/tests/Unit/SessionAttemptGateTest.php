<?php

declare(strict_types=1);

use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Plugins\PurrQuest\Progression\ProgressionService;
use Plugins\PurrQuest\Session\QuestNotAvailableException;
use Plugins\PurrQuest\Session\SessionAttemptService;

/**
 * ╨С╨╗╨╛╨║ 1 тАФ ╤Б╨╡╤А╨▓╨╡╤А╨╜╤Л╨╣ ╨│╨╡╨╣╤В ╤Б╤В╨░╤А╤В╨░ ╨┤╤А╨╕╨╗╨╗╨░ (╨╜╨░╤Е╨╛╨┤╨║╨░ B1). ╨Ф╤А╨╕╨╗╨╗ ╨╝╨╛╨╢╨╜╨╛ ╨╜╨░╤З╨░╤В╤М ╤В╨╛╨╗╤М╨║╨╛
 * ╨╡╤Б╨╗╨╕ ╨┐╨╕╤В╨╛╨╝╨╡╤Ж ╨╖╨░╨┐╨╕╤Б╨░╨╜ ╨╜╨░ ╨┐╤А╨╛╨│╤А╨░╨╝╨╝╤Г ╨Ш ╨╡╨│╨╛ ╤Н╤В╨░╨┐ тАФ ╤В╨╡╨║╤Г╤Й╨╕╨╣ (╨╜╨╡ ╨╖╨░╨▒╨╗╨╛╨║╨╕╤А╨╛╨▓╨░╨╜).
 * ╨н╤В╨╛ ╨╖╨░╨║╤А╤Л╨▓╨░╨╡╤В ╤Г╤В╨╡╤З╨║╤Г XP/╨╝╨╡╤В╤А╨╕╨║ ╨╖╨░ ╨╜╨╡-╨╛╤В╨║╤А╤Л╤В╤Л╨╣ ╨║╨╛╨╜╤В╨╡╨╜╤В ╨▓ ╨╕╤Б╤В╨╛╤З╨╜╨╕╨║╨╡.
 */

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

beforeEach(function (): void {
    PurrQuestContent::seedDefinitions($this->app->make(DefinitionSeeder::class), $this->app->make(\Polymorph\PluginSdk\Validation\ValidationConstraints::class));
    $records = $this->app->make(RecordStore::class);

    // ╨Ь╨╕╨╜╨╕╨╝╨░╨╗╤М╨╜╤Л╨╣ ╨║╤Г╤А╤Б ╤Б ╨┤╨▓╤Г╨╝╤П ╤Н╤В╨░╨┐╨░╨╝╨╕ (stage_2 ╨╖╨░╨▒╨╗╨╛╨║╨╕╤А╨╛╨▓╨░╨╜ ╨┐╤А╨╕ ╨╖╨░╨┐╨╕╤Б╨╕).
    $records->create(PurrQuestContent::DEF_PROGRAMS, [
        'code' => 'test_course', 'type' => 'course', 'category' => 'bonding',
        'title' => 'Test Course', 'order' => 1,
    ]);
    $records->create(PurrQuestContent::DEF_PROGRAM_STAGES, [
        'code' => 'test_stage_1', 'program_code' => 'test_course', 'title' => 'Stage 1',
        'description' => '', 'order' => 1,
        'blocks' => [['code' => 'drill_a', 'type' => 'drill', 'difficulty' => 'easy', 'base_xp' => 20, 'mastery_target' => 3]],
    ]);
    $records->create(PurrQuestContent::DEF_PROGRAM_STAGES, [
        'code' => 'test_stage_2', 'program_code' => 'test_course', 'title' => 'Stage 2',
        'description' => '', 'order' => 2,
        'blocks' => [['code' => 'drill_b', 'type' => 'drill', 'difficulty' => 'easy', 'base_xp' => 20, 'mastery_target' => 3]],
    ]);

    $this->attempts = $this->app->make(SessionAttemptService::class);
    $this->enrollment = $this->app->make(EnrollmentService::class);
    $this->progression = $this->app->make(ProgressionService::class);
});

it('rejects starting a drill for a pet that is not enrolled in the program', function (): void {
    expect(fn () => $this->attempts->start(userId: 1, programCode: 'test_course', stageCode: 'test_stage_1', blockCode: 'drill_a', petId: 8))
        ->toThrow(QuestNotAvailableException::class);
});

it('rejects starting a drill on a stage that is still locked', function (): void {
    $this->enrollment->enroll(petId: 7, programCode: 'test_course'); // current = test_stage_1

    expect(fn () => $this->attempts->start(userId: 1, programCode: 'test_course', stageCode: 'test_stage_2', blockCode: 'drill_b', petId: 7))
        ->toThrow(QuestNotAvailableException::class);
});

it('allows starting a drill on the current stage of an enrolled program', function (): void {
    $this->enrollment->enroll(petId: 7, programCode: 'test_course');

    $attempt = $this->attempts->start(userId: 1, programCode: 'test_course', stageCode: 'test_stage_1', blockCode: 'drill_a', petId: 7);

    expect($attempt->petId)->toBe(7)
        ->and($attempt->status)->toBe(SessionAttemptService::STATUS_RUNNING);
});

it('still awards xp on the gated happy path (no regression)', function (): void {
    $this->enrollment->enroll(petId: 7, programCode: 'test_course');
    $attempt = $this->attempts->start(userId: 1, programCode: 'test_course', stageCode: 'test_stage_1', blockCode: 'drill_a', petId: 7);

    $this->attempts->finish($attempt, result: '', outcome: 'calm');

    expect($this->progression->summary(7)['totalXp'])->toBeGreaterThan(0);
});

it('does not award xp to an unenrolled pet because the attempt cannot be created', function (): void {
    // ╨У╨╡╨╣╤В ╨▓ ╨╕╤Б╤В╨╛╤З╨╜╨╕╨║╨╡: start() ╨▒╤А╨╛╤Б╨░╨╡╤В тЖТ finish ╨╜╨╕╨║╨╛╨│╨┤╨░ ╨╜╨╡ ╨▓╤Л╨╖╤Л╨▓╨░╨╡╤В╤Б╤П тЖТ XP ╨╜╨╡ ╤В╨╡╤З╤С╤В.
    try {
        $this->attempts->start(userId: 1, programCode: 'test_course', stageCode: 'test_stage_1', blockCode: 'drill_a', petId: 9);
    } catch (QuestNotAvailableException) {
        // ╨╛╨╢╨╕╨┤╨░╨╡╨╝╨╛
    }

    expect($this->progression->summary(9)['totalXp'])->toBe(0);
});