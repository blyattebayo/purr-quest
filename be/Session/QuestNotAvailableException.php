<?php

declare(strict_types=1);

namespace Plugins\PurrQuest\Session;

/**
 * Дрилл нельзя начать в текущем состоянии: питомец не записан на программу
 * или его этап ещё заблокирован. Бросается из SessionAttemptService::start()
 * как серверный гейт против начисления XP/метрик за не-открытый контент (B1).
 * Контроллер маппит в 409 Conflict.
 */
final class QuestNotAvailableException extends \RuntimeException
{
}
