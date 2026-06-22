<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Session;

use Plugins\PurrQuest\Content\ProgramService;

/**
 * Лёгкий адаптивный движок (Ф1). По последним попыткам питомца на конкретном
 * квесте и реакции (outcome) рекомендует следующий шаг: повторить, взять полегче,
 * усложнить или признать освоенным. Чистая детерминированная логика — без записи
 * состояния, легко тестируется. Влияет на подсказку после финиша и на карточке.
 */
final class AdaptationService
{
    /** Сколько последних попыток учитываем. */
    private const WINDOW = 3;

    public function __construct(
        private readonly ProgramService $programs,
        private readonly SessionAttemptService $attempts,
    ) {
    }

    /**
     * @return array{recommendation: string, nextCode: ?string, nextTitle: ?string, reason: string}
     */
    public function recommend(int $petId, string $programCode, string $stageCode, string $blockCode): array
    {
        $found = $this->programs->findBlock($programCode, $stageCode, $blockCode);
        $block = $found['block'] ?? [];
        $recent = $this->attempts->recentForPetDrill($petId, $programCode, $stageCode, $blockCode, self::WINDOW);

        $outcomes = array_values(array_filter(array_map(
            static fn (Attempt $a): ?string => $a->outcome,
            $recent,
        )));

        $struggling = $this->count($outcomes, ['refused', 'stressed']);
        $calm = $this->count($outcomes, ['calm']);

        $easierCode = is_string($block['easier_code'] ?? null) ? $block['easier_code'] : null;
        $harderCode = is_string($block['harder_code'] ?? null) ? $block['harder_code'] : null;

        // Тяжело идёт (≥2 из последних — отказ/стресс) → снизить планку.
        if ($struggling >= 2) {
            if ($easierCode !== null) {
                return $this->step('easier', $easierCode, 'Пару раз было тяжело — попробуйте шаг полегче, без спешки.');
            }

            return $this->step('slow_down', null, 'Пару раз было тяжело — снизьте темп и повторите спокойнее.');
        }

        // Стабильно спокойно (≥2 раза calm) → можно усложнить или признать освоенным.
        if ($calm >= 2) {
            if ($harderCode !== null) {
                return $this->step('harder', $harderCode, 'Уверенно и спокойно — готовы попробовать шаг посложнее.');
            }

            return $this->step('mastered', null, 'Стабильно спокойно — этот навык освоен. Так держать!');
        }

        return $this->step('keep', null, 'Закрепляем — повторяйте в том же темпе.');
    }

    /**
     * @param list<string> $outcomes
     * @param list<string> $needles
     */
    private function count(array $outcomes, array $needles): int
    {
        return count(array_filter($outcomes, static fn (string $o): bool => in_array($o, $needles, true)));
    }

    /** @return array{recommendation: string, nextCode: ?string, nextTitle: ?string, reason: string} */
    private function step(string $recommendation, ?string $nextCode, string $reason): array
    {
        $nextTitle = $nextCode !== null ? $nextCode : null;

        return [
            'recommendation' => $recommendation,
            'nextCode' => $nextCode,
            'nextTitle' => $nextTitle,
            'reason' => $reason,
        ];
    }
}
