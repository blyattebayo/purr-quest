import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import type { MetricSummary, ProgramSummaryDto } from '../api/types';
import { PageHeader } from '../ui/PageHeader';
import { PaperCard } from '../ui/PaperCard';
import { ProgressBar } from '../ui/ProgressBar';
import { glyph } from '../ui/glyph';
import { stagePosition } from '../ui/labels';

const WEEKDAY = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function localDateIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Прогресс активного питомца: уровень, недельный календарь, программы и метрики. */
export const ProgressPage = observer(function ProgressPage() {
  const { progressionStore, petStore, metricsStore, programStore } = useStore();
  const navigate = useNavigate();

  const petId = petStore.activePet?.id ?? null;

  useEffect(() => {
    void progressionStore.load();
    void programStore.loadList();
    if (petId !== null) {
      void metricsStore.load(petId);
    }
  }, [progressionStore, programStore, metricsStore, petId]);

  const s = progressionStore.summary;
  const pet = petStore.activePet;
  const metrics = metricsStore.metrics;
  const activePrograms = programStore.list.filter((p) => p.enrollment?.status === 'active');
  const graduatedPrograms = programStore.list.filter((p) => p.enrollment?.status === 'graduated');
  const today = localDateIso();

  return (
    <div>
      <PageHeader eyebrow={pet?.name ? `${pet.name} 🐾` : 'На этой неделе'} title="Прогресс" />

      {/* Уровень */}
      <PaperCard tape className="mt-5 overflow-hidden p-4">
        <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/60">
          <span>Уровень {s?.level ?? 1}</span>
          <span>{s ? s.totalXp - s.currentLevelXp : 0} / {s ? s.nextLevelXp - s.currentLevelXp : 0} XP</span>
        </div>
        <ProgressBar percent={progressionStore.levelProgressPct} className="mt-2" />
        <div className="mt-3 flex gap-2">
          <span className="rounded-full bg-yellow-warm/50 px-3 py-1 text-xs font-bold">🔥 серия {s?.streakDays ?? 0}</span>
          <span className="rounded-full bg-dusty-blue/15 px-3 py-1 text-xs font-bold">✨ {s?.totalXp ?? 0} XP</span>
        </div>
      </PaperCard>

      {/* Недельный календарь */}
      <PaperCard className="mt-4 p-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Эта неделя</p>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {(s?.weekActivity ?? []).map((day) => {
            const isToday = day.date === today;
            return (
              <div key={day.date} className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-extrabold uppercase text-brown-ink/50">{WEEKDAY[day.weekday - 1]}</span>
                <div
                  className={`grid h-10 w-full place-items-center rounded-2xl text-base ${
                    day.done
                      ? 'bg-sage/30 text-sage'
                      : isToday
                        ? 'border-2 border-dashed border-orange-reward bg-yellow-warm/30 text-orange-reward'
                        : 'bg-beige/25 text-brown-ink/30'
                  }`}
                >
                  {day.done ? '🐾' : isToday ? '•' : ''}
                </div>
              </div>
            );
          })}
        </div>
      </PaperCard>

      {activePrograms.length > 0 ? (
        <>
          <h3 className="mt-6 text-base font-bold">Активные программы</h3>
          <div className="mt-3 space-y-2.5">
            {activePrograms.map((program) => (
              <ProgramProgressRow key={program.code} program={program} onOpen={() => navigate(segmentPath(`programs/${program.code}`))} />
            ))}
          </div>
        </>
      ) : null}

      {graduatedPrograms.length > 0 ? (
        <>
          <h3 className="mt-6 text-base font-bold">Пройденные программы</h3>
          <div className="mt-3 space-y-2.5">
            {graduatedPrograms.map((program) => (
              <ProgramProgressRow key={program.code} program={program} onOpen={() => navigate(segmentPath(`programs/${program.code}`))} />
            ))}
          </div>
        </>
      ) : null}

      {/* Динамика — видимый результат (метрики) */}
      {metrics.length > 0 ? (
        <>
          <h3 className="mt-6 text-base font-bold">Динамика</h3>
          <div className="mt-3 space-y-2.5">
            {metrics.map((m) => (
              <MetricRow key={m.code} m={m} />
            ))}
          </div>
        </>
      ) : null}

    </div>
  );
});

function ProgramProgressRow({ program, onOpen }: { program: ProgramSummaryDto; onOpen: () => void }) {
  return (
    <PaperCard className="flex items-center gap-3 p-3" onClick={onOpen}>
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-parchment text-lg">{glyph(program.icon, '🎓')}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-bold">{program.title}</p>
          <p className="shrink-0 text-xs font-bold text-brown-ink/60">
            {program.enrollment?.status === 'graduated'
              ? '🎓'
              : program.type === 'habit'
                ? `${program.progressPct}%`
                : stagePosition(program.stageNumber, program.stagesTotal)}
          </p>
        </div>
        <ProgressBar percent={program.progressPct} className="mt-1.5" height="h-2.5" barClassName={program.type === 'habit' ? 'bg-dusty-blue' : 'bg-sage'} />
      </div>
    </PaperCard>
  );
}

/** Мини-график серии метрики (0..10). */
function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) {
    return null;
  }
  const w = 64;
  const h = 22;
  const max = 10;
  const step = w / (points.length - 1);
  const d = points
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(h - (v / max) * h).toFixed(1)}`)
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function MetricRow({ m }: { m: MetricSummary }) {
  const improved = m.direction === 'up' ? m.delta > 0 : m.delta < 0;
  const flat = m.delta === 0;
  const deltaLabel = flat ? '·' : `${m.delta > 0 ? '+' : ''}${m.delta}`;
  return (
    <PaperCard className="flex items-center gap-3 p-3">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-parchment text-lg">{m.emoji}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-bold">{m.label}</p>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
              flat ? 'bg-beige/30 text-brown-ink/55' : improved ? 'bg-sage/25 text-sage' : 'bg-coral/20 text-coral'
            }`}
          >
            {flat ? 'без изм.' : `${deltaLabel} ${improved ? '↑' : '↓'}`}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <ProgressBar percent={m.current * 10} className="flex-1" height="h-2.5" barClassName={improved ? 'bg-sage' : 'bg-dusty-blue'} />
          <span className="w-8 shrink-0 text-right text-xs font-bold text-brown-ink/60">{m.current}/10</span>
          <span className={improved ? 'text-sage' : 'text-dusty-blue'}>
            <Sparkline points={m.points} />
          </span>
        </div>
      </div>
    </PaperCard>
  );
}
