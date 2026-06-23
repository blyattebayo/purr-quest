<?php

declare(strict_types=1);

use Polymorph\PluginSdk\Routing\CoreMiddleware;
use Polymorph\PluginSdk\Routing\PluginRoutes;
use Polymorph\PluginSdk\Routing\RouteGroup;
use Plugins\PurrQuest\Http\Controllers\PurrQuestAchievementController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestAssessmentController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestAttemptController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestBootstrapController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestJournalController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestMetricsController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestPetController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestProgramController;
use Plugins\PurrQuest\Http\Controllers\PurrQuestProgressionController;

return PluginRoutes::for('purr_quest')
    // Пользовательская зона под сессионной аутентификацией ядра. Обычным
    // игрокам отдельная capability не нужна — доступ к объектам (попытка,
    // питомец, семья) проверяется по владению в контроллерах.
    // Блоки 1–3: bootstrap + каталог + игровой цикл попыток.
    ->api(function (RouteGroup $r): void {
        $r->get('/bootstrap', [PurrQuestBootstrapController::class, 'index'])
            ->name('bootstrap');

        // Игровой цикл drill-попытки: старт → финиш (server-authoritative).
        $r->post('/drill-attempts', [PurrQuestAttemptController::class, 'store'])
            ->name('attempts.store');
        $r->get('/drill-attempts/{attempt}', [PurrQuestAttemptController::class, 'show'])
            ->name('attempts.show');
        $r->post('/drill-attempts/{attempt}/finish', [PurrQuestAttemptController::class, 'finish'])
            ->name('attempts.finish');
        $r->put('/drill-attempts/{attempt}/note', [PurrQuestJournalController::class, 'updateNote'])
            ->name('attempts.note');
        $r->get('/attempt-history', [PurrQuestJournalController::class, 'activePetHistory'])
            ->name('attempts.history');

        // Ассессмент (Ф3): опросник, текущий результат, отправка ответов.
        $r->get('/assessment/questions', [PurrQuestAssessmentController::class, 'questions'])
            ->name('assessment.questions');
        $r->get('/pets/{pet}/assessment', [PurrQuestAssessmentController::class, 'show'])
            ->name('assessment.show');
        $r->post('/pets/{pet}/assessment', [PurrQuestAssessmentController::class, 'store'])
            ->name('assessment.store');

        // Программы (Ф2): каталог, деталь, запись активного питомца.
        $r->get('/programs', [PurrQuestProgramController::class, 'index'])
            ->name('programs.index');
        $r->get('/programs/{program}', [PurrQuestProgramController::class, 'show'])
            ->name('programs.show');
        $r->post('/programs/{program}/enroll', [PurrQuestProgramController::class, 'enroll'])
            ->name('programs.enroll');

        // Метрики и отчёт (Ф4): динамика питомца + экспорт для специалиста.
        $r->get('/pets/{pet}/metrics', [PurrQuestMetricsController::class, 'index'])->name('metrics.index');
        $r->post('/pets/{pet}/metrics', [PurrQuestMetricsController::class, 'store'])->name('metrics.store');
        $r->get('/pets/{pet}/report', [PurrQuestMetricsController::class, 'report'])->name('metrics.report');

        $r->get('/progression', [PurrQuestProgressionController::class, 'index'])
            ->name('progression');
        $r->get('/achievements', [PurrQuestAchievementController::class, 'index'])
            ->name('achievements');

        // Питомцы (мультикот). Владение проверяется по user_id в контроллере.
        $r->get('/pets', [PurrQuestPetController::class, 'index'])->name('pets.index');
        $r->post('/pets', [PurrQuestPetController::class, 'store'])->name('pets.store');
        $r->get('/pets/{pet}/profile', [PurrQuestPetController::class, 'profile'])->name('pets.profile');
        $r->get('/pets/{pet}/attempt-history', [PurrQuestJournalController::class, 'petHistory'])->name('pets.history');
        $r->put('/pets/{pet}', [PurrQuestPetController::class, 'update'])->name('pets.update');
        $r->post('/pets/{pet}/activate', [PurrQuestPetController::class, 'activate'])->name('pets.activate');
        $r->delete('/pets/{pet}', [PurrQuestPetController::class, 'destroy'])->name('pets.destroy');
    }, middleware: [CoreMiddleware::JWT_AUTH])
    ->toArray();
