<?php

declare(strict_types=1);

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Session\AttemptQuery;

/**
 * ╨С╨╗╨╛╨║ 2 / B3 тАФ ╨╡╨┤╨╕╨╜╤Л╨╣ ╨╕╤Б╤В╨╛╤З╨╜╨╕╨║ ╤З╤В╨╡╨╜╨╕╨╣ ╨╝╨░╤Б╤В╨╡╤А╨╕ ╨╕╨╖ ╨┐╨╛╨┐╤Л╤В╨╛╨║. ╨д╨╕╨║╤Б╨╕╤А╤Г╨╡╤В ╨┐╨╛╨▓╨╡╨┤╨╡╨╜╨╕╨╡,
 * ╨║╨╛╤В╨╛╤А╨╛╨╡ ╤А╨░╨╜╤М╤И╨╡ ╨▒╤Л╨╗╨╛ ╨┐╤А╨╛╨┤╤Г╨▒╨╗╨╕╤А╨╛╨▓╨░╨╜╨╛ ╨▓ SessionAttemptService ╨╕ EnrollmentService.
 */

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

function seedPurrQuestAttempt(RecordStore $records, array $overrides = []): void
{
    $records->create(PurrQuestContent::DEF_ATTEMPTS, array_merge([
        'pet_id' => 1,
        'program_code' => 'p',
        'stage_code' => 's',
        'block_code' => 'b',
        'status' => 'completed',
        'outcome' => 'calm',
        'day' => Carbon::today()->toDateString(),
        'finished_at' => Carbon::now()->toIso8601String(),
    ], $overrides));
}

beforeEach(function (): void {
    PurrQuestContent::seedDefinitions($this->app->make(DefinitionSeeder::class), $this->app->make(\Polymorph\PluginSdk\Validation\ValidationConstraints::class));
    $this->records = $this->app->make(RecordStore::class);
    $this->query = $this->app->make(AttemptQuery::class);
});

it('counts unique calm days, collapsing multiple calm attempts on the same day', function (): void {
    seedPurrQuestAttempt($this->records, ['day' => '2026-06-10', 'finished_at' => '2026-06-10T09:00:00+00:00']);
    seedPurrQuestAttempt($this->records, ['day' => '2026-06-10', 'finished_at' => '2026-06-10T18:00:00+00:00']);
    seedPurrQuestAttempt($this->records, ['day' => '2026-06-11', 'finished_at' => '2026-06-11T09:00:00+00:00']);

    expect($this->query->calmMasteryDays(1, 'p', 's', 'b'))->toBe(2);
});

it('ignores non-calm and unfinished attempts when counting mastery days', function (): void {
    seedPurrQuestAttempt($this->records, ['outcome' => 'cautious', 'day' => '2026-06-10', 'finished_at' => '2026-06-10T09:00:00+00:00']);
    seedPurrQuestAttempt($this->records, ['outcome' => 'calm', 'finished_at' => null, 'day' => null]);

    expect($this->query->calmMasteryDays(1, 'p', 's', 'b'))->toBe(0);
});

it('counts calm attempts made today', function (): void {
    seedPurrQuestAttempt($this->records); // today, calm
    seedPurrQuestAttempt($this->records, ['day' => '2026-06-01', 'finished_at' => '2026-06-01T09:00:00+00:00']); // not today

    expect($this->query->calmAttemptsToday(1, 'p', 's', 'b'))->toBe(1);
});

it('reports doneToday for a meaningful attempt finished today', function (): void {
    seedPurrQuestAttempt($this->records, ['outcome' => null, 'status' => 'safe_stop']);

    expect($this->query->doneToday(1, 'p', 's', 'b'))->toBeTrue()
        ->and($this->query->doneToday(1, 'p', 's', 'OTHER'))->toBeFalse();
});