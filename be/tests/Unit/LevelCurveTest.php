<?php

declare(strict_types=1);

use Plugins\PurrQuest\Progression\LevelCurve;

/**
 * ╨е╨░╤А╨░╨║╤В╨╡╤А╨╕╨╖╨░╤Ж╨╕╨╛╨╜╨╜╤Л╨╡ ╤В╨╡╤Б╤В╤Л ╨║╤А╨╕╨▓╨╛╨╣ ╤Г╤А╨╛╨▓╨╜╨╡╨╣ (╨С╨╗╨╛╨║ 0). ╨н╨║╤Б╨┐╨╛╨╜╨╡╨╜╤В╨░ BASE=100, GROWTH=1.5.
 * incrementToNext(L) = round(100 * 1.5^(L-1)).
 */

uses(\Polymorph\PluginTestKit\PluginTestCase::class);

beforeEach(function (): void {
    $this->curve = new LevelCurve();
});

it('computes the xp increment to reach the next level', function (int $level, int $expected): void {
    expect($this->curve->incrementToNext($level))->toBe($expected);
})->with([
    'L1тЖТL2' => [1, 100],
    'L2тЖТL3' => [2, 150],
    'L3тЖТL4' => [3, 225],
    'L4тЖТL5' => [4, 338], // round(100*1.5^3=337.5) тЖТ 338
]);

it('computes cumulative xp required to be at a level (level 1 = 0)', function (int $level, int $expected): void {
    expect($this->curve->cumulativeForLevel($level))->toBe($expected);
})->with([
    'L1' => [1, 0],
    'L2' => [2, 100],
    'L3' => [3, 250],   // 100 + 150
    'L4' => [4, 475],   // 100 + 150 + 225
]);

it('derives the level from total xp at and around thresholds', function (int $xp, int $expectedLevel): void {
    expect($this->curve->levelForXp($xp))->toBe($expectedLevel);
})->with([
    'zero' => [0, 1],
    'just below L2' => [99, 1],
    'exactly L2' => [100, 2],
    'just below L3' => [249, 2],
    'exactly L3' => [250, 3],
    'just below L4' => [474, 3],
    'exactly L4' => [475, 4],
]);