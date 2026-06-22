<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Progression;

/**
 * Экспоненциальная кривая уровней. Чистый класс — детерминированная функция
 * накопленного XP. incrementToNext(L) = round(BASE * GROWTH^(L-1)).
 */
final class LevelCurve
{
    private const BASE = 100;
    private const GROWTH = 1.5;
    private const MAX_LEVEL = 100;

    /** Сколько XP нужно, чтобы перейти с уровня $level на $level+1. */
    public function incrementToNext(int $level): int
    {
        return (int) round(self::BASE * (self::GROWTH ** ($level - 1)));
    }

    /** Накопленный XP, требуемый, чтобы быть НА уровне $level (уровень 1 = 0). */
    public function cumulativeForLevel(int $level): int
    {
        $sum = 0;
        for ($l = 1; $l < $level; $l++) {
            $sum += $this->incrementToNext($l);
        }

        return $sum;
    }

    public function levelForXp(int $totalXp): int
    {
        $level = 1;
        while ($level < self::MAX_LEVEL && $this->cumulativeForLevel($level + 1) <= $totalXp) {
            $level++;
        }

        return $level;
    }
}
