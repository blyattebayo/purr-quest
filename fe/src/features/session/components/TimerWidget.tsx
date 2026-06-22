import { useEffect, useMemo, useState } from 'react';
import { PaperCard } from '../../../ui/PaperCard';
import { PqButton } from '../../../ui/Button';

/**
 * Опциональный таймер дрилла. Состояние локально и эфемерно (обратный отсчёт),
 * сбрасывается при смене длительности блока. Вынесен из SessionPlayer (F3).
 */
export function TimerWidget({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setLeft(seconds);
    setRunning(false);
  }, [seconds]);

  useEffect(() => {
    if (!running || left <= 0) {
      return;
    }
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [running, left]);

  const mmss = useMemo(() => `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, [left]);

  return (
    <PaperCard className="mt-5 flex items-center justify-between p-4">
      <span className="text-3xl font-bold tabular-nums">{mmss}</span>
      <div className="flex gap-2">
        <PqButton variant="secondary" onClick={() => setRunning((v) => !v)}>
          {running ? 'Пауза' : '⏱ Старт'}
        </PqButton>
        <PqButton
          variant="ghost"
          onClick={() => {
            setRunning(false);
            setLeft(seconds);
          }}
        >
          Сброс
        </PqButton>
      </div>
    </PaperCard>
  );
}
