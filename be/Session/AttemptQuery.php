<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Session;

use Illuminate\Support\Carbon;
use Polymorph\PluginSdk\Data\RecordStore;
use Plugins\PurrQuest\Content\PurrQuestContent;

/**
 * Единый источник чтений мастери/активности из попыток (definition
 * purr_quest.attempts). Раньше эта логика дублировалась в SessionAttemptService
 * и EnrollmentService (находка B3) — теперь оба сервиса делегируют сюда, чтобы
 * счёт «спокойных дней» и «сделано сегодня» не расходился между экранами.
 */
final class AttemptQuery
{
    private const DEF = PurrQuestContent::DEF_ATTEMPTS;

    public function __construct(private readonly RecordStore $records)
    {
    }

    /** Число уникальных дней с calm-заходом по дриллу (основа mastery курса). */
    public function calmMasteryDays(int $petId, string $programCode, string $stageCode, string $blockCode): int
    {
        $days = [];
        foreach ($this->records->query(self::DEF)
            ->where('pet_id', $petId)
            ->where('program_code', $programCode)
            ->where('stage_code', $stageCode)
            ->where('block_code', $blockCode)
            ->where('outcome', 'calm')
            ->whereNotNull('finished_at')
            ->get() as $row) {
            $day = (string) ($row->get('day') ?: substr((string) $row->get('finished_at'), 0, 10));
            if ($day !== '') {
                $days[$day] = true;
            }
        }

        return count($days);
    }

    /** Сколько calm-заходов по дриллу сегодня (для «освоено» — только при первом). */
    public function calmAttemptsToday(int $petId, string $programCode, string $stageCode, string $blockCode): int
    {
        return count($this->records->query(self::DEF)
            ->where('pet_id', $petId)
            ->where('program_code', $programCode)
            ->where('stage_code', $stageCode)
            ->where('block_code', $blockCode)
            ->where('outcome', 'calm')
            ->where('day', Carbon::today()->toDateString())
            ->get());
    }

    /** Привычка-дрилл «сделан сегодня» = есть meaningful-попытка с днём = сегодня. */
    public function doneToday(int $petId, string $programCode, string $stageCode, string $blockCode): bool
    {
        return $this->records->query(self::DEF)
            ->where('pet_id', $petId)
            ->where('program_code', $programCode)
            ->where('stage_code', $stageCode)
            ->where('block_code', $blockCode)
            ->where('day', Carbon::today()->toDateString())
            ->whereIn('status', [SessionAttemptService::STATUS_COMPLETED, SessionAttemptService::STATUS_SAFE_STOP])
            ->first() !== null;
    }
}
