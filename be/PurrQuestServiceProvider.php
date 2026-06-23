<?php

declare(strict_types=1);

namespace Plugins\PurrQuest;

use Polymorph\PluginSdk\Data\DefinitionSeeder;
use Polymorph\PluginSdk\PluginServiceProvider;
use Polymorph\PluginSdk\Validation\ValidationConstraints;
use Plugins\PurrQuest\Achievements\AchievementService;
use Plugins\PurrQuest\Assessment\AssessmentService;
use Plugins\PurrQuest\Content\ProgramService;
use Plugins\PurrQuest\Content\PurrQuestContent;
use Plugins\PurrQuest\Metrics\MetricsService;
use Plugins\PurrQuest\Pets\PetService;
use Plugins\PurrQuest\Programs\EnrollmentService;
use Plugins\PurrQuest\Progression\LevelCurve;
use Plugins\PurrQuest\Progression\ProgressionService;
use Plugins\PurrQuest\Session\AdaptationService;
use Plugins\PurrQuest\Session\AttemptQuery;
use Plugins\PurrQuest\Session\RewardCalculator;
use Plugins\PurrQuest\Session\SessionAttemptService;

final class PurrQuestServiceProvider extends PluginServiceProvider
{
    protected function pluginId(): string
    {
        return 'purr_quest';
    }

    protected function singletons(): array
    {
        return [
            PurrQuestContent::class,
            ProgramService::class,
            EnrollmentService::class,
            AssessmentService::class,
            MetricsService::class,
            RewardCalculator::class,
            LevelCurve::class,
            ProgressionService::class,
            AttemptQuery::class,
            SessionAttemptService::class,
            AdaptationService::class,
            PetService::class,
            AchievementService::class,
        ];
    }

    protected function onEnable(): void
    {
        // Идемпотентно: схемы каталога + стартовый контент (треки и сессии).
        PurrQuestContent::seedDefinitions(
            $this->app->make(DefinitionSeeder::class),
            $this->app->make(ValidationConstraints::class),
        );
        $this->app->make(PurrQuestContent::class)->seedContent();
    }
}
