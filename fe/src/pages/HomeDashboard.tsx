import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import type { DrillBlock, PlanDto } from '../api/types';
import { PaperCard } from '../ui/PaperCard';
import { ProgressBar } from '../ui/ProgressBar';
import { PqButton } from '../ui/Button';
import { Sticker } from '../ui/Sticker';
import { glyph } from '../ui/glyph';
import { stagePosition } from '../ui/labels';

/** Приветствие по времени суток. */
function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

/** Главная v2: один следующий шаг курса + фоновые привычки. */
export const HomeDashboard = observer(function HomeDashboard() {
  const { user, bootstrapStore, progressionStore, petStore, sessionStore } = useStore();
  const navigate = useNavigate();
  const s = progressionStore.summary;
  const pet = petStore.activePet;
  const plan = bootstrapStore.plan;

  const startDrill = async (programCode: string, stageCode: string, block: DrillBlock) => {
    if (sessionStore.starting) {
      return;
    }
    const id = await sessionStore.start(programCode, stageCode, block.code);
    if (id) {
      navigate(segmentPath(`attempts/${id}`));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-brown-ink/60">{greeting()}</p>
          <h1 className="text-xl font-bold leading-tight">
            {user ? `${user.name ?? 'Вы'}, готовы` : 'Готовы'} <br />к спокойной практике
          </h1>
        </div>
        <button
          onClick={() => navigate(segmentPath('profile'))}
          aria-label="Профиль и настройки"
          className="grid h-11 w-11 place-items-center rounded-full bg-ivory text-lg shadow"
        >
          ⚙
        </button>
      </div>

      {bootstrapStore.needsAssessment ? (
        <button
          onClick={() => navigate(segmentPath('assessment'))}
          className="mt-5 flex w-full items-center gap-3 rounded-3xl border-2 border-dashed border-orange-reward/50 bg-yellow-warm/30 p-4 text-left"
        >
          <span className="text-3xl">🧭</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold">Узнаем вашего кота</p>
            <p className="text-xs text-brown-ink/60">Короткий ассессмент → рекомендация курса и предпросмотр пути.</p>
          </div>
          <span className="shrink-0 text-xs font-extrabold text-orange-reward">Пройти →</span>
        </button>
      ) : null}

      <PaperCard tape className="mt-5 overflow-hidden p-4">
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-yellow-warm/60 text-3xl shadow-[0_0_0_3px_var(--color-ivory),0_0_0_4px_oklch(0.5_0.03_60_/_0.2),0_6px_12px_-6px_oklch(0.4_0.04_60_/_0.3)]">
              {pet?.avatar || '🐱'}
            </div>
            <Sticker color="orange" rotate={-12} className="absolute -bottom-1 -right-3 !px-2 !py-0.5 !text-[10px]">
              Ур. {s?.level ?? 1}
            </Sticker>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold">{pet?.name ?? 'Ваш котофей'}</h2>
            <p className="mt-0.5 text-xs font-bold text-sage">
              {pet?.age ? `${pet.age} · спокойствие важнее скорости` : 'Спокойствие важнее скорости'}
            </p>
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/60">
                <span>
                  XP {s ? s.totalXp - s.currentLevelXp : 0} / {s ? s.nextLevelXp - s.currentLevelXp : 0}
                </span>
                <span>Ур. {(s?.level ?? 1) + 1} скоро</span>
              </div>
              <ProgressBar percent={progressionStore.levelProgressPct} className="mt-1" />
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-yellow-warm/50 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/60">Серия</p>
            <p className="mt-0.5 text-lg font-bold">🔥 {s?.streakDays ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-dusty-blue/15 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/60">Всего XP</p>
            <p className="mt-0.5 text-lg font-bold">✨ {s?.totalXp ?? 0}</p>
          </div>
        </div>
      </PaperCard>

      <div className="mt-6 flex items-center justify-between">
        <h3 className="text-base font-bold">Сегодня</h3>
        <button onClick={() => navigate(segmentPath('programs'))} className="text-xs font-bold text-orange-reward">
          Все программы
        </button>
      </div>

      {plan ? (
        <NextActionCard
          plan={plan}
          starting={sessionStore.starting}
          onOpenProgram={() => navigate(segmentPath(`programs/${plan.programCode}`))}
          onStartDrill={(block) => void startDrill(plan.programCode, plan.stageCode, block)}
        />
      ) : (
        <PaperCard className="mt-3 p-5 text-center" onClick={() => navigate(segmentPath('programs'))}>
          <div className="text-3xl">🎓</div>
          <p className="mt-2 text-sm text-brown-ink/60">Выберите ведущий курс — Home будет показывать один следующий шаг.</p>
          <PqButton block variant="secondary" className="mt-3">
            Выбрать программу
          </PqButton>
        </PaperCard>
      )}

      {bootstrapStore.habits.length > 0 ? (
        <>
          <h3 className="mt-6 text-base font-bold">Фоновые привычки</h3>
          <div className="mt-3 space-y-2">
            {bootstrapStore.habits.map((habit) => (
              <PaperCard key={habit.programCode} className="flex items-center gap-3 p-3">
                <button
                  onClick={() => navigate(segmentPath(`programs/${habit.programCode}`))}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-yellow-warm/50 text-xl"
                  aria-label="Открыть привычку"
                >
                  {glyph(habit.programIcon, '🕯️')}
                </button>
                <button
                  onClick={() => navigate(segmentPath(`programs/${habit.programCode}`))}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-bold">{habit.programTitle}</p>
                  <p className="text-xs text-brown-ink/60">
                    {habit.doneToday ? 'Сделано сегодня — завтра можно снова' : 'Сделайте сегодня для серии'}
                  </p>
                </button>
                {habit.doneToday ? (
                  <span className="shrink-0 rounded-full bg-sage/25 px-3 py-1 text-xs font-extrabold text-sage">✅ Готово</span>
                ) : habit.drill && habit.stageCode ? (
                  <button
                    disabled={sessionStore.starting}
                    onClick={() => void startDrill(habit.programCode, habit.stageCode!, habit.drill!)}
                    className="shrink-0 rounded-full bg-orange-reward px-3 py-1 text-xs font-extrabold text-primary-foreground disabled:opacity-50"
                  >
                    Сделать
                  </button>
                ) : (
                  <span
                    className="shrink-0 cursor-pointer text-xs font-extrabold text-orange-reward"
                    onClick={() => navigate(segmentPath(`programs/${habit.programCode}`))}
                  >
                    Открыть →
                  </span>
                )}
              </PaperCard>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
});

function NextActionCard({
  plan,
  starting,
  onOpenProgram,
  onStartDrill,
}: {
  plan: PlanDto;
  starting: boolean;
  onOpenProgram: () => void;
  onStartDrill: (block: DrillBlock) => void;
}) {
  const action = plan.nextAction;

  return (
    <PaperCard className="mt-3 overflow-hidden p-4" onClick={onOpenProgram}>
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-yellow-warm/50 text-xl">
          {glyph(plan.programIcon, '🎓')}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{plan.programTitle}</p>
          <p className="line-clamp-2 text-xs text-brown-ink/55">{stagePosition(plan.stageNumber, plan.stagesTotal)} · {plan.stageTitle}</p>
        </div>
        <span className="shrink-0 text-xs font-extrabold text-brown-ink/45">{plan.progressPct}%</span>
      </div>
      <ProgressBar percent={plan.progressPct} className="mt-2" height="h-1.5" />

      {action?.type === 'drill' ? (
        <PqButton
          block
          className="mt-3"
          loading={starting}
          onClick={(e) => {
            e.stopPropagation();
            onStartDrill(action.block);
          }}
        >
          Начать практику: {action.block.title}
        </PqButton>
      ) : (
        <p className="mt-3 rounded-xl bg-sage/15 p-2.5 text-center text-sm font-bold">Этап пройден — откройте программу 🎉</p>
      )}
    </PaperCard>
  );
}
