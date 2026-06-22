import { observer } from 'mobx-react-lite';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../../../app/navConfig';
import { useStore } from '../../../app/stores/StoreContext';
import type { DrillBlock, QuestOutcome } from '../../../api/types';
import { PaperCard } from '../../../ui/PaperCard';
import { PqButton } from '../../../ui/Button';
import { Spinner } from '../../../ui/Spinner';
import { IncompleteConfirmSheet } from './IncompleteConfirmSheet';
import { MicroStepList } from './MicroStepList';
import { OutcomeSheet } from './OutcomeSheet';
import { RewardModal } from './RewardModal';
import { TimerWidget } from './TimerWidget';

/** Drill player v2 — оркестрирует под-компоненты (таймер, чек-лист, листы реакции). */
export const SessionPlayer = observer(function SessionPlayer({ attemptId }: { attemptId: number }) {
  const store = useStore();
  const { sessionStore, programStore } = store;
  const navigate = useNavigate();
  const [checked, setChecked] = useState<string[]>([]);
  const [outcomeOpen, setOutcomeOpen] = useState(false);
  const [incompleteConfirmOpen, setIncompleteConfirmOpen] = useState(false);

  useEffect(() => {
    if (!sessionStore.attempt || sessionStore.attempt.id !== attemptId) {
      void sessionStore.loadAttempt(attemptId);
    }
  }, [sessionStore, attemptId]);

  const attempt = sessionStore.attempt;
  useEffect(() => {
    if (attempt?.programCode && programStore.detail?.code !== attempt.programCode) {
      void programStore.loadDetail(attempt.programCode);
    }
  }, [attempt?.programCode, programStore, programStore.detail?.code]);

  const block = useMemo<DrillBlock | null>(() => {
    if (!attempt || !programStore.detail) {
      return null;
    }
    const stage = programStore.detail.stages.find((s) => s.code === attempt.stageCode);
    const found = stage?.blocks.find((b) => b.type === 'drill' && b.code === attempt.blockCode);
    return found?.type === 'drill' ? found : null;
  }, [attempt, programStore.detail]);

  const toggle = (key: string) =>
    setChecked((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));

  const openOutcome = () => {
    const totalSteps = block?.micro_steps.length ?? 0;
    if (checked.length < totalSteps) {
      setIncompleteConfirmOpen(true);
      return;
    }
    setOutcomeOpen(true);
  };

  const submitOutcome = (outcome: QuestOutcome, note: string) => {
    setOutcomeOpen(false);
    void sessionStore.finish(attemptId, { outcome, repsDone: checked.length, journalNote: note });
  };

  const safeStop = () => {
    void sessionStore.finish(attemptId, { result: 'safeStop' });
  };

  const closeReward = () => {
    sessionStore.clearFinish();
    // Один скоординированный рефреш зависимого состояния вместо ручной цепочки рефетчей.
    void store.invalidate('progression', 'bootstrap', 'achievements', 'journal');
    navigate(segmentPath(''));
  };

  if (sessionStore.finishResult) {
    return <RewardModal finish={sessionStore.finishResult} onClose={closeReward} />;
  }

  if (!attempt || !block) {
    return <Spinner label="Загрузка действия…" />;
  }

  if (attempt.finishedAt) {
    return (
      <PaperCard className="mt-6 p-5 text-center">
        <p className="text-sm font-bold">Это действие уже завершено.</p>
        <PqButton block variant="secondary" className="mt-4" onClick={() => navigate(segmentPath(''))}>
          На главную
        </PqButton>
      </PaperCard>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <button onClick={() => navigate(segmentPath(''))} aria-label="Назад на главную" className="grid h-10 w-10 place-items-center rounded-full bg-ivory shadow">
          ←
        </button>
        <span className="text-xs font-bold text-brown-ink/60">{block.difficulty ?? 'easy'} · +{block.base_xp ?? 15} XP</span>
      </div>

      <h1 className="mt-4 text-2xl font-bold">{block.title}</h1>
      <p className="mt-1 text-sm text-brown-ink/70">{block.objective}</p>

      {block.mastery ? (
        <PaperCard className="mt-5 bg-yellow-warm/30 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/55">Мастерство</p>
          <p className="mt-1 text-sm font-bold">
            {block.mastery.calmDays}/{block.mastery.target} спокойных дней. Засчитывается максимум один calm-день.
          </p>
        </PaperCard>
      ) : null}

      {block.timer_seconds ? <TimerWidget seconds={block.timer_seconds} /> : null}

      <MicroStepList steps={block.micro_steps} checked={checked} onToggle={toggle} />

      {block.reward_marker ? (
        <PaperCard className="mt-5 bg-sage/15 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/55">Маркер награды</p>
          <p className="mt-1 text-sm font-bold">{block.reward_marker}</p>
        </PaperCard>
      ) : null}

      {block.stop_signals && block.stop_signals.length > 0 ? (
        <div className="mt-4 rounded-2xl border-2 border-dashed border-orange-reward/40 bg-coral/10 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Остановитесь, если заметили</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {block.stop_signals.map((f) => (
              <span key={f} className="rounded-full bg-coral/20 px-2 py-0.5 text-[11px] font-bold text-brown-ink/80">
                🚩 {f}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {block.tip ? (
        <PaperCard className="mt-5 flex items-start gap-3 bg-yellow-warm/35 p-4">
          <span className="text-xl">🫶</span>
          <p className="text-sm font-medium text-brown-ink/80">{block.tip}</p>
        </PaperCard>
      ) : null}

      <PqButton block className="mt-6" loading={sessionStore.finishing} onClick={openOutcome}>
        Завершить
      </PqButton>
      <button onClick={safeStop} className="mt-3 block w-full text-center text-xs font-bold text-brown-ink/55 underline-offset-4 hover:underline">
        Остановиться спокойно — это тоже прогресс
      </button>

      {incompleteConfirmOpen ? (
        <IncompleteConfirmSheet
          onCancel={() => setIncompleteConfirmOpen(false)}
          onConfirm={() => {
            setIncompleteConfirmOpen(false);
            setOutcomeOpen(true);
          }}
        />
      ) : null}

      {outcomeOpen ? (
        <OutcomeSheet finishing={sessionStore.finishing} onSelect={submitOutcome} onClose={() => setOutcomeOpen(false)} />
      ) : null}
    </div>
  );
});
