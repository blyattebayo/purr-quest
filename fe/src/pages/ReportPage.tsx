import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import type { ReportDto } from '../api/types';
import { PageHeader } from '../ui/PageHeader';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { profileTraits, stagePosition } from '../ui/labels';

const OUTCOME_LABEL: Record<string, string> = {
  calm: 'спокойно',
  cautious: 'с осторожностью',
  refused: 'отказался',
  stressed: 'стресс',
};

/**
 * Отчёт для ветеринара/зоопсихолога (Ф4): профиль, динамика метрик, программы,
 * последние занятия. Печатаемая страница (window.print) — без PDF-инфры.
 */
export const ReportPage = observer(function ReportPage() {
  const { metricsStore, petStore } = useStore();
  const navigate = useNavigate();
  const petId = petStore.activePet?.id ?? null;

  useEffect(() => {
    if (petId !== null) {
      void metricsStore.loadReport(petId);
    }
  }, [metricsStore, petId]);

  const report = metricsStore.report;

  if (metricsStore.loadingReport || !report) {
    return <Spinner label="Собираем отчёт…" />;
  }

  return (
    <div className="pq-report-page">
      <PageHeader
        eyebrow="Для специалиста"
        title="Отчёт о питомце"
        onBack={() => navigate(segmentPath('progress'))}
        right={
          <button
            onClick={() => window.print()}
            aria-label="Печать"
            className="pq-no-print grid h-10 w-10 place-items-center rounded-full bg-ivory shadow"
          >
            🖨
          </button>
        }
      />

      <ReportBody report={report} />

      <div className="pq-no-print">
        <PqButton block className="mt-6" onClick={() => window.print()}>
          Сохранить / распечатать
        </PqButton>
      </div>
      <p className="mt-3 text-center text-[11px] text-brown-ink/50">
        Это сводка наблюдений владельца, не диагноз. Покажите её ветеринарному специалисту.
      </p>
    </div>
  );
});

function ReportBody({ report }: { report: ReportDto }) {
  const p = report.derivedProfile;
  return (
    <div className="pq-report-body mt-5 space-y-4">
      <PaperCard className="p-5">
        <p className="text-lg font-bold">{report.pet.name}</p>
        <p className="text-xs text-brown-ink/60">
          {[report.pet.age, ...profileTraits(p)].filter(Boolean).join(' · ') || 'профиль питомца'}
        </p>
        {p ? (
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
            <span className="rounded-full bg-coral/15 px-2 py-0.5">тревожность {p.fear_level}/10</span>
            <span className="rounded-full bg-sage/20 px-2 py-0.5">общительность {p.sociability}/10</span>
            <span className="rounded-full bg-yellow-warm/40 px-2 py-0.5">энергия {p.energy}/10</span>
          </div>
        ) : null}
        {report.stressedRecent > 0 ? (
          <p className="mt-2 text-xs font-bold text-coral">⚠️ Тревожных исходов недавно: {report.stressedRecent}</p>
        ) : null}
      </PaperCard>

      {report.metrics.length > 0 ? (
        <PaperCard className="p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Динамика</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {report.metrics.map((m) => (
              <li key={m.code} className="flex items-center justify-between">
                <span>{m.emoji} {m.label}</span>
                <span className="font-bold">
                  {m.first} → {m.current}/10 {m.delta !== 0 ? `(${m.delta > 0 ? '+' : ''}${m.delta})` : ''}
                </span>
              </li>
            ))}
          </ul>
        </PaperCard>
      ) : null}

      {report.programs.length > 0 ? (
        <PaperCard className="p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Программы</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {report.programs.map((pr) => (
              <li key={pr.title} className="flex items-center justify-between">
                <span>{pr.title}</span>
                <span className="font-bold text-brown-ink/60">
                  {pr.status === 'graduated' ? 'пройдена 🎓' : stagePosition(pr.stageNumber, pr.stagesTotal)}
                </span>
              </li>
            ))}
          </ul>
        </PaperCard>
      ) : null}

      {report.recentAttempts.length > 0 ? (
        <PaperCard className="p-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Последние занятия</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {report.recentAttempts.slice(0, 10).map((a) => (
              <li key={`${a.finishedAt ?? 'unknown'}:${a.sessionTitle}`} className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 flex-1 truncate">{a.sessionTitle}</span>
                  <span className="shrink-0 text-xs font-bold text-brown-ink/55">
                    {a.outcome ? OUTCOME_LABEL[a.outcome] ?? a.outcome : a.result ?? '—'}
                  </span>
                </div>
                {a.note ? <p className="rounded-xl bg-parchment/70 p-2 text-xs text-brown-ink/70">{a.note}</p> : null}
              </li>
            ))}
          </ul>
        </PaperCard>
      ) : null}
    </div>
  );
}
