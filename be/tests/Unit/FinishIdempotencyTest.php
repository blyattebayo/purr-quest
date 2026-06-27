<?php

declare(strict_types=1);

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Metrics\MetricsService;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Plugins\PurrQuest\Session\SessionAttemptService;

/**
 * ╨С╨╗╨╛╨║ 2 / B2 тАФ ╨┐╨╛╨▒╨╛╤З╨╜╤Л╨╡ ╤Н╤Д╤Д╨╡╨║╤В╤Л finish (╨╝╨╡╤В╤А╨╕╨║╨╕/╨░╤З╨╕╨▓╨║╨╕/╨┐╤А╨╛╨│╤А╨╡╤Б╤Б) ╨╕╨┤╨╡╨╝╨┐╨╛╤В╨╡╨╜╤В╨╜╤Л
 * ╨┐╨╛ attempt_id ╤З╨╡╤А╨╡╨╖ ledger ╨┐╤А╨╛╨│╤А╨╡╤Б╤Б╨╕╨╕. ╨Х╤Б╨╗╨╕ ╨┐╨╛╨┐╤Л╤В╨║╨░ ╤Г╨╢╨╡ ┬л╨╖╨░╤Б╤В╨╛╨╗╨▒╨╗╨╡╨╜╨░┬╗ (╨│╨╛╨╜╨║╤Г
 * ╨▓╤Л╨╕╨│╤А╨░╨╗ ╨┤╤А╤Г╨│╨╛╨╣ ╨╖╨░╨┐╤А╨╛╤Б) тАФ ╨╝╨╡╤В╤А╨╕╨║╨╕ ╨Э╨Х ╨┤╨▓╨╕╨│╨░╤О╤В╤Б╤П ╨┐╨╛╨▓╤В╨╛╤А╨╜╨╛.
 */

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

beforeEach(function (): void {
    PurrQuestContent::seedDefinitions($this->app->make(DefinitionSeeder::class), $this->app->make(\Polymorph\PluginSdk\Validation\ValidationConstraints::class));
    $records = $this->app->make(RecordStore::class);

    $records->create(PurrQuestContent::DEF_PROGRAMS, [
        'code' => 'test_course', 'type' => 'course', 'category' => 'bonding', 'title' => 'TC', 'order' => 1,
    ]);
    $records->create(PurrQuestContent::DEF_PROGRAM_STAGES, [
        'code' => 'test_stage_1', 'program_code' => 'test_course', 'title' => 'S1', 'description' => '', 'order' => 1,
        'blocks' => [[
            'code' => 'drill_a', 'type' => 'drill', 'difficulty' => 'easy', 'base_xp' => 20, 'mastery_target' => 3,
            'affects_metrics' => [['metric' => 'carrier_calmness', 'calm' => 2]],
        ]],
    ]);

    $this->records = $records;
    $this->attempts = $this->app->make(SessionAttemptService::class);
    $this->metrics = $this->app->make(MetricsService::class);
    $this->app->make(EnrollmentService::class)->enroll(petId: 7, programCode: 'test_course');
});

it('moves a metric on the first (awarded) finish', function (): void {
    $attempt = $this->attempts->start(userId: 1, programCode: 'test_course', stageCode: 'test_stage_1', blockCode: 'drill_a', petId: 7);

    $this->attempts->finish($attempt, result: '', outcome: 'calm');

    // base 5 + calm(+2) = 7
    expect($this->metrics->currentValue(7, 'carrier_calmness'))->toBe(7);
});

it('does not move the metric again when the attempt was already claimed in the ledger', function (): void {
    $attempt = $this->attempts->start(userId: 1, programCode: 'test_course', stageCode: 'test_stage_1', blockCode: 'drill_a', petId: 7);

    // ╨б╨╕╨╝╤Г╨╗╨╕╤А╤Г╨╡╨╝ ┬л╨│╨╛╨╜╨║╤Г┬╗: ╨┤╤А╤Г╨│╨╛╨╣ ╨╖╨░╨┐╤А╨╛╤Б ╤Г╨╢╨╡ ╨╖╨░╤Б╤В╨╛╨╗╨▒╨╕╨╗ ╤Н╤В╤Г ╨┐╨╛╨┐╤Л╤В╨║╤Г ╨▓ ledger.
    $this->records->create(PurrQuestContent::DEF_PROGRESSION_EVENTS, [
        'attempt_id' => $attempt->id,
        'pet_id' => 7,
        'reason' => 'drill_finish',
        'xp' => 20,
        'day' => Carbon::today()->toDateString(),
    ]);

    $this->attempts->finish($attempt, result: '', outcome: 'calm');

    // applyFinish ╨▓╨╡╤А╨╜╤Г╨╗ false тЖТ ╨╝╨╡╤В╤А╨╕╨║╨░ ╨╜╨╡ ╨╖╨░╨┐╨╕╤Б╨░╨╜╨░ ╤Н╤В╨╕╨╝ finish.
    expect($this->metrics->currentValue(7, 'carrier_calmness'))->toBeNull();
});