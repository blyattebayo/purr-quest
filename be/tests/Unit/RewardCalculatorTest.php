<?php

declare(strict_types=1);

use Plugins\PurrQuest\Session\RewardCalculator;
use Plugins\PurrQuest\Session\SessionAttemptService;

/**
 * ╨е╨░╤А╨░╨║╤В╨╡╤А╨╕╨╖╨░╤Ж╨╕╨╛╨╜╨╜╤Л╨╡ ╤В╨╡╤Б╤В╤Л ╤Д╨╛╤А╨╝╤Г╨╗╤Л ╨╜╨░╨│╤А╨░╨┤ (╨С╨╗╨╛╨║ 0 тАФ ╤Б╨╡╤В╨║╨░ ╨▒╨╡╨╖╨╛╨┐╨░╤Б╨╜╨╛╤Б╤В╨╕).
 * ╨д╨╕╨║╤Б╨╕╤А╤Г╤О╤В ╨в╨Х╨Ъ╨г╨й╨Х╨Х ╨┐╨╛╨▓╨╡╨┤╨╡╨╜╨╕╨╡ ╨┐╨╡╤А╨╡╨┤ ╤А╨╡╤Д╨░╨║╤В╨╛╤А╨╕╨╜╨│╨╛╨╝, ╨╜╨╡ ┬л╨║╨░╨║ ╨┤╨╛╨╗╨╢╨╜╨╛ ╨▒╤Л╤В╤М┬╗.
 *
 * ╨д╨╛╤А╨╝╤Г╨╗╨░: round(baseXp * difficultyMult * resultMult * outcomeMult)
 *   difficulty: easy 1.0 / medium 1.25 / hard 1.5 (╨╕╨╜╨░╤З╨╡ 1.0)
 *   result:     completed 1.0 / safe_stop 0.6 / failed 0.0 (╨╕╨╜╨░╤З╨╡ 0.0)
 *   outcome:    calm 1.0 / cautious 0.9 / refused 1.0 / stressed 1.0 (null/╨╕╨╜╨░╤З╨╡ 1.0)
 */

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

beforeEach(function (): void {
    $this->calc = new RewardCalculator();
});

it('applies difficulty multipliers on a completed quest', function (int $base, string $difficulty, int $expected): void {
    expect($this->calc->xp($base, $difficulty, SessionAttemptService::STATUS_COMPLETED))->toBe($expected);
})->with([
    'easy ├Ч1.0' => [100, 'easy', 100],
    'medium ├Ч1.25' => [100, 'medium', 125],
    'hard ├Ч1.5' => [100, 'hard', 150],
    'unknown difficulty falls back to ├Ч1.0' => [100, 'extreme', 100],
]);

it('treats safe_stop as a real reward (├Ч0.6), never zero', function (): void {
    expect($this->calc->xp(100, 'hard', SessionAttemptService::STATUS_SAFE_STOP))->toBe(90)
        ->and($this->calc->xp(15, 'easy', SessionAttemptService::STATUS_SAFE_STOP))->toBe(9);
});

it('awards nothing for a failed quest', function (): void {
    expect($this->calc->xp(100, 'hard', SessionAttemptService::STATUS_FAILED))->toBe(0)
        ->and($this->calc->xp(100, 'hard', 'totally_unknown_result'))->toBe(0);
});

it('applies the cautious outcome as a light 0.9 discount, others neutral', function (): void {
    // calm/refused/stressed тЖТ ├Ч1.0 (refused/stressed ╤Г╨╢╨╡ ╤Г╤З╤В╨╡╨╜╤Л ╤З╨╡╤А╨╡╨╖ safe_stop)
    expect($this->calc->xp(15, 'easy', SessionAttemptService::STATUS_COMPLETED, 'calm'))->toBe(15)
        ->and($this->calc->xp(15, 'easy', SessionAttemptService::STATUS_COMPLETED, 'cautious'))->toBe(14) // round(13.5)
        ->and($this->calc->xp(15, 'easy', SessionAttemptService::STATUS_SAFE_STOP, 'stressed'))->toBe(9) // 15*0.6*1.0
        ->and($this->calc->xp(15, 'easy', SessionAttemptService::STATUS_SAFE_STOP, 'refused'))->toBe(9);
});

it('rounds half away from zero', function (): void {
    // 13.5 тЖТ 14 (PHP round() half-up)
    expect($this->calc->xp(15, 'easy', SessionAttemptService::STATUS_COMPLETED, 'cautious'))->toBe(14);
});