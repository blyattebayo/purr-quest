<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Metrics;

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\PluginRecord;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;

/**
 * Поведенческие метрики питомца во времени (Ф4 «видимый результат»). Append-only
 * серия 0..10; «текущее» = последняя точка. Наполняется из outcome квестов
 * (affects_metrics), baseline из ассессмента и ручных отметок. Чистая логика,
 * без наград — метрика это наблюдение, а не очки.
 */
final class MetricsService
{
    private const DEF = PurrQuestContent::DEF_METRICS;

    private const MIN = 0;
    private const MAX = 10;

    /** Каталог метрик: код → метаданные. direction = куда «лучше». */
    public const CATALOG = [
        'carrier_calmness' => ['label' => 'Спокойствие к переноске', 'direction' => 'up', 'emoji' => '🧺'],
        'stress_tolerance' => ['label' => 'Стрессоустойчивость', 'direction' => 'up', 'emoji' => '🌿'],
        'sociability' => ['label' => 'Общительность', 'direction' => 'up', 'emoji' => '🤝'],
        'litter_calm' => ['label' => 'Спокойствие с лотком', 'direction' => 'up', 'emoji' => '🧹'],
        'bite_control' => ['label' => 'Мягкость в игре', 'direction' => 'up', 'emoji' => '🪶'],
        'scratch_redirect' => ['label' => 'Выбор когтеточки', 'direction' => 'up', 'emoji' => '🐾'],
        'harness_confidence' => ['label' => 'Уверенность в шлейке', 'direction' => 'up', 'emoji' => '🌿'],
        'home_rules_consistency' => ['label' => 'Единые правила дома', 'direction' => 'up', 'emoji' => '🏠'],
    ];

    public function __construct(private readonly RecordStore $records)
    {
    }

    /** Записывает точку метрики (значение клампится 0..10). */
    public function record(int $petId, string $metricCode, int $value, string $source, ?string $day = null): void
    {
        if (!isset(self::CATALOG[$metricCode])) {
            return;
        }

        $this->records->create(self::DEF, [
            'pet_id' => $petId,
            'metric_code' => $metricCode,
            'value' => $this->clamp($value),
            'source' => $source,
            'day' => $day ?? Carbon::today()->toDateString(),
            'recorded_at' => Carbon::now()->toIso8601String(),
        ]);
    }

    /**
     * Двигает метрики по outcome квеста (affects_metrics). Дельта на исход;
     * новое значение = clamp(текущее|нейтральное 5 + дельта). Возвращает изменения.
     *
     * @return list<array{code: string, value: int}>
     */
    public function applyFromOutcome(int $petId, mixed $session, ?string $outcome): array
    {
        return $this->applyEffectsFromOutcome($petId, $session->affectsMetrics ?? [], $outcome);
    }

    /**
     * @param mixed $effects list<array{metric: string, calm?: int, cautious?: int, refused?: int, stressed?: int}>
     * @return list<array{code: string, value: int}>
     */
    public function applyEffectsFromOutcome(int $petId, mixed $effects, ?string $outcome): array
    {
        if ($outcome === null || !is_array($effects) || $effects === []) {
            return [];
        }
        $current = $this->currentValues($petId);
        $changed = [];

        foreach ($effects as $effect) {
            if (!is_array($effect)) {
                continue;
            }
            $code = is_string($effect['metric'] ?? null) ? $effect['metric'] : null;
            if ($code === null || !isset(self::CATALOG[$code])) {
                continue;
            }
            $delta = (int) ($effect[$outcome] ?? 0);
            if ($delta === 0) {
                continue;
            }
            $base = $current[$code] ?? 5;
            $value = $this->clamp($base + $delta);
            $this->record($petId, $code, $value, 'quest');
            $current[$code] = $value;
            $changed[] = ['code' => $code, 'value' => $value];
        }

        return $changed;
    }

    /** Текущее значение метрики (последняя точка) или null. */
    public function currentValue(int $petId, string $metricCode): ?int
    {
        // Последняя точка по recorded_at (микросекундная точность — см. record()).
        $row = $this->records->query(self::DEF)
            ->where('pet_id', $petId)
            ->where('metric_code', $metricCode)
            ->orderByDesc('recorded_at')
            ->first();

        return $row !== null ? (int) $row->get('value') : null;
    }

    /** @return array<string, int> код метрики → последнее значение */
    public function currentValues(int $petId): array
    {
        $rows = $this->records->query(self::DEF)
            ->where('pet_id', $petId)
            ->orderByDesc('recorded_at')
            ->get();

        $latest = [];
        foreach ($rows as $row) {
            $code = $row->string('metric_code');
            if (!array_key_exists($code, $latest)) {
                $latest[$code] = (int) $row->get('value');
            }
        }

        return $latest;
    }

    /**
     * Сводка для UI: по каждой метрике с данными — текущее, стартовое, тренд, точки.
     *
     * @return list<array<string, mixed>>
     */
    public function summary(int $petId): array
    {
        $rows = $this->records->query(self::DEF)
            ->where('pet_id', $petId)
            ->orderBy('recorded_at')
            ->get();

        /** @var array<string, list<array{day: string, value: int}>> $byCode */
        $byCode = [];
        foreach ($rows as $row) {
            $code = $row->string('metric_code');
            $byCode[$code][] = ['day' => (string) $row->get('day'), 'value' => (int) $row->get('value')];
        }

        $out = [];
        foreach (self::CATALOG as $code => $meta) {
            $points = $byCode[$code] ?? [];
            if ($points === []) {
                continue;
            }
            $first = $points[0]['value'];
            $current = $points[count($points) - 1]['value'];
            $out[] = [
                'code' => $code,
                'label' => $meta['label'],
                'direction' => $meta['direction'],
                'emoji' => $meta['emoji'],
                'current' => $current,
                'first' => $first,
                'delta' => $current - $first,
                'points' => array_map(static fn (array $p): int => $p['value'], $points),
            ];
        }

        return $out;
    }

    private function clamp(int $value): int
    {
        return max(self::MIN, min(self::MAX, $value));
    }
}
