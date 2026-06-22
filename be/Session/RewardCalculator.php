<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Session;

/**
 * Серверная формула наград. Чистый класс — единственный источник истины по
 * начислению. Ключевое правило домена: safe-stop НЕ поражение (множитель 0.6),
 * иначе продукт подталкивает к unsafe-completion.
 *
 *   awardedXp = round(baseXp * difficultyMultiplier * resultMultiplier * outcomeMultiplier)
 *
 * Ф1: outcome — тонкий сигнал реакции питомца. «cautious» (прошло, но с трудом)
 * даёт лёгкое снижение; refused/stressed уже отражены через safe_stop, поэтому
 * их outcome-множитель = 1.0 (не штрафуем дважды).
 */
final class RewardCalculator
{
    private const DIFFICULTY_MULTIPLIER = [
        'easy' => 1.0,
        'medium' => 1.25,
        'hard' => 1.5,
    ];

    private const RESULT_MULTIPLIER = [
        SessionAttemptService::STATUS_COMPLETED => 1.0,
        SessionAttemptService::STATUS_SAFE_STOP => 0.6,
        SessionAttemptService::STATUS_FAILED => 0.0,
    ];

    private const OUTCOME_MULTIPLIER = [
        'calm' => 1.0,
        'cautious' => 0.9,
        'refused' => 1.0,
        'stressed' => 1.0,
    ];

    public function xp(int $baseXp, string $difficulty, string $result, ?string $outcome = null): int
    {
        $difficultyMultiplier = self::DIFFICULTY_MULTIPLIER[$difficulty] ?? 1.0;
        $resultMultiplier = self::RESULT_MULTIPLIER[$result] ?? 0.0;
        $outcomeMultiplier = $outcome !== null ? (self::OUTCOME_MULTIPLIER[$outcome] ?? 1.0) : 1.0;

        return (int) round($baseXp * $difficultyMultiplier * $resultMultiplier * $outcomeMultiplier);
    }
}
