import type { Coaching, FinishResponse } from '../../../api/types';
import { PqButton } from '../../../ui/Button';
import { Sticker } from '../../../ui/Sticker';
import { glyph } from '../../../ui/glyph';

/** Подсказка показывается только при трудностях (поддержать, а не праздновать). */
function strugglingHint(coaching: Coaching | null): string | null {
  if (!coaching) {
    return null;
  }
  if (coaching.recommendation === 'easier') {
    return 'Совет: возьмите полегче';
  }
  if (coaching.recommendation === 'slow_down') {
    return 'Совет: снизьте темп';
  }
  return null;
}

/** Итог попытки. safe_stop подаётся как ответственное поведение, а не провал. */
export function RewardModal({
  finish,
  onClose,
}: {
  finish: FinishResponse;
  onClose: () => void;
}) {
  const isSafeStop = finish.result === 'safe_stop';
  const isFailed = finish.result === 'failed';

  const emoji = isFailed ? '🌱' : isSafeStop ? '👏' : '🎉';
  const title = isSafeStop
    ? 'Вы вовремя остановились'
    : isFailed
      ? 'Квест не засчитан'
      : 'Квест завершён!';
  const subtitle = isSafeStop
    ? 'Ответственное решение — тоже прогресс.'
    : isFailed
      ? 'Ничего страшного, попробуйте спокойнее в следующий раз.'
      : 'Отличная спокойная работа.';

  return (
    <div className="pq-overlay fixed inset-0 z-40 grid place-items-center bg-brown-ink/40 px-6" onClick={onClose}>
      <div className="pq-pop paper-card w-full max-w-sm p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-yellow-warm/60 text-4xl">{emoji}</div>
        <h2 className="mt-4 text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-brown-ink/70">{subtitle}</p>

        <div className="mt-4 flex justify-center gap-2">
          <Sticker color="orange" rotate={-3}>+{finish.xp} XP</Sticker>
        </div>

        {finish.unlocked.length > 0 ? (
          <div className="mt-5 rounded-2xl border-2 border-dashed border-orange-reward/40 bg-yellow-warm/30 p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Новый стикер!</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              {finish.unlocked.map((u) => (
                <div key={u.code} className="flex flex-col items-center gap-1">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-ivory text-2xl shadow-[0_0_0_3px_oklch(0.85_0.03_75_/_0.5)]">
                    {glyph(u.emoji)}
                  </span>
                  <span className="text-[11px] font-extrabold text-brown-ink/80">{u.title}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Навык освоен — только когда дрилл реально достиг mastery_target. */}
        {finish.masteredDrill ? (
          <div className="mt-5 rounded-2xl border-2 border-sage bg-sage/20 p-4">
            <p className="text-2xl">🎉</p>
            <p className="mt-1 text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Навык освоен</p>
            <p className="mt-0.5 text-sm font-bold">Стабильно спокойно несколько дней. Так держать!</p>
          </div>
        ) : null}

        {/* Выпуск этапа/программы — крупная новость */}
        {finish.graduated.length > 0 ? (
          <div className="mt-5 space-y-2">
            {finish.graduated.map((g) => (
              <div
                key={`${g.type}:${g.stageCode ?? g.programCode}`}
                className={`rounded-2xl border-2 p-4 ${g.type === 'program' ? 'border-sage bg-sage/20' : 'border-orange-reward/40 bg-yellow-warm/40'}`}
              >
                <p className="text-2xl">{g.type === 'program' ? '🎓' : '🎉'}</p>
                <p className="mt-1 text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">
                  {g.type === 'program' ? 'Программа пройдена!' : 'Этап пройден!'}
                </p>
                <p className="mt-0.5 text-sm font-bold">{g.title}</p>
              </div>
            ))}
          </div>
        ) : null}

        {/* Подсказка — только когда тяжело (поддержать), без «освоено/усложнить». */}
        {strugglingHint(finish.coaching) ? (
          <div className="mt-5 rounded-2xl border-2 border-dusty-blue/30 bg-dusty-blue/10 p-4 text-left">
            <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">{strugglingHint(finish.coaching)}</p>
            <p className="mt-1 text-sm text-brown-ink/80">{finish.coaching?.reason}</p>
          </div>
        ) : null}

        {finish.attempt.journalNote ? (
          <div className="mt-5 rounded-2xl border-2 border-border bg-ivory/70 p-4 text-left">
            <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Заметка в журнале</p>
            <p className="mt-1 text-sm text-brown-ink/80">{finish.attempt.journalNote}</p>
          </div>
        ) : null}

        <PqButton block className="mt-6" onClick={onClose}>
          Готово
        </PqButton>
      </div>
    </div>
  );
}
