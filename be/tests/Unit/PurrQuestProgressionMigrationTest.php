<?php

declare(strict_types=1);

use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Progression\ProgressionService;

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

beforeEach(function (): void {
    PurrQuestContent::seedDefinitions($this->app->make(DefinitionSeeder::class), $this->app->make(\Polymorph\PluginSdk\Validation\ValidationConstraints::class));
    $user = $this->actingAs(1);
    $this->uid = (int) $user->id;
    $this->petId = 777; // progression ╨┐╤А╨╕╨▓╤П╨╖╨░╨╜╨░ ╨║ pet_id (FK ╨║ ╨╖╨░╨┐╨╕╤Б╨╕ ╨┐╨╕╤В╨╛╨╝╤Ж╨░ ╨╜╨╡ ╨╜╤Г╨╢╨╡╨╜)
});

it('applies finish: xp and streak; idempotent by attempt', function (): void {
    $prog = $this->app->make(ProgressionService::class);

    $s1 = $prog->applyFinish($this->petId, $this->uid, attemptId: 1, xp: 15);
    expect($s1['totalXp'])->toBe(15)
        ->and($s1['level'])->toBe(1)
        ->and($s1['streakDays'])->toBe(1);

    $s2 = $prog->applyFinish($this->petId, $this->uid, attemptId: 2, xp: 20);
    expect($s2['totalXp'])->toBe(35);

    // ╨Я╨╛╨▓╤В╨╛╤А attempt 1 тАФ ╨╜╨╕╤З╨╡╨│╨╛ ╨╜╨╡ ╨╜╨░╤З╨╕╤Б╨╗╤П╨╡╤В (╨╕╨┤╨╡╨╝╨┐╨╛╤В╨╡╨╜╤В╨╜╨╛╤Б╤В╤М ╨┐╨╛ attempt_id).
    $s3 = $prog->applyFinish($this->petId, $this->uid, attemptId: 1, xp: 999);
    expect($s3['totalXp'])->toBe(35);
});

it('levels up when crossing the curve', function (): void {
    $prog = $this->app->make(ProgressionService::class);

    $prog->applyFinish($this->petId, $this->uid, attemptId: 10, xp: 60);
    $summary = $prog->applyFinish($this->petId, $this->uid, attemptId: 11, xp: 50);

    // total 110 тЙе 100 (cumulativeForLevel(2)) тЖТ ╤Г╤А╨╛╨▓╨╡╨╜╤М 2
    expect($summary['totalXp'])->toBe(110)
        ->and($summary['level'])->toBe(2);
});

it('returns empty summary without a pet', function (): void {
    $summary = $this->app->make(ProgressionService::class)->summary(null);

    expect($summary['totalXp'])->toBe(0)
        ->and($summary['level'])->toBe(1);
});