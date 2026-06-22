import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import type { ProgramSummaryDto } from '../api/types';
import { PageHeader } from '../ui/PageHeader';
import { PaperCard } from '../ui/PaperCard';
import { ProgressBar } from '../ui/ProgressBar';
import { Spinner } from '../ui/Spinner';
import { Sticker } from '../ui/Sticker';
import { glyph } from '../ui/glyph';
import { difficultyLabel, stagePosition, stagesWord } from '../ui/labels';

/** Каталог программ — многонедельных курсов с обещанием результата. */
export const ProgramsPage = observer(function ProgramsPage() {
  const { programStore } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    void programStore.loadList();
  }, [programStore]);

  const groups = programStore.list.reduce<Record<string, ProgramSummaryDto[]>>((acc, program) => {
    acc[program.category] = [...(acc[program.category] ?? []), program];
    return acc;
  }, {});

  return (
    <div>
      <PageHeader eyebrow="Путь к результату" title="Программы" />

      {programStore.loadingList && programStore.list.length === 0 ? (
        <Spinner label="Загрузка программ…" />
      ) : (
        <div className="mt-5 space-y-6">
          {Object.entries(groups).map(([category, programs]) => (
            <section key={category}>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-brown-ink/55">{categoryLabel(category)}</h2>
              <div className="mt-3 space-y-4">
                {programs.map((program, i) => (
                  <ProgramCard
                    key={program.code}
                    program={program}
                    wobble={i % 2 === 0 ? 1 : 2}
                    onOpen={() => navigate(segmentPath(`programs/${program.code}`))}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
});

function statusBadge(program: ProgramSummaryDto): { label: string; color: 'sage' | 'orange' | 'blue' } | null {
  if (program.enrollment?.status === 'graduated') {
    return { label: 'выпуск 🎓', color: 'sage' };
  }
  if (program.enrollment?.status === 'active') {
    return { label: 'в процессе', color: 'orange' };
  }
  return null;
}

function categoryLabel(category: string): string {
  return {
    travel: 'Поездки и переноска',
    behavior: 'Поведение и связь',
    routine: 'Фоновые привычки',
  }[category] ?? category;
}

function ProgramCard({
  program,
  wobble,
  onOpen,
}: {
  program: ProgramSummaryDto;
  wobble: 0 | 1 | 2 | 3;
  onOpen: () => void;
}) {
  const badge = statusBadge(program);
  const enrolled = program.enrollment !== null;
  const typeLabel = program.type === 'habit' ? 'привычка' : 'курс';

  return (
    <PaperCard wobble={wobble} className="overflow-hidden p-5" onClick={onOpen}>
      <div className="flex items-start gap-3">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-yellow-warm/50 text-3xl">
          {glyph(program.icon, '🎓')}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-bold leading-tight">{program.title}</h2>
              <p className="text-xs font-bold text-brown-ink/55">{program.subtitle}</p>
            </div>
            {badge ? (
              <Sticker color={badge.color} rotate={5} className="!px-2 !py-0.5 !text-[10px]">
                {badge.label}
              </Sticker>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-brown-ink/75">🎯 {program.outcomePromise}</p>

          <div className="mt-3 flex items-center gap-3 text-[11px] font-bold text-brown-ink/55">
            <span>{typeLabel}</span>
            <span>· {program.stagesTotal} {stagesWord(program.stagesTotal)}</span>
            <span>· {difficultyLabel(program.difficulty)}</span>
          </div>

          {enrolled ? (
            <div className="mt-3">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/55">
                <span>{program.enrollment?.status === 'graduated' ? 'Программа пройдена' : stagePosition(program.stageNumber, program.stagesTotal)}</span>
                <span>{program.progressPct}%</span>
              </div>
              <ProgressBar percent={program.progressPct} className="mt-1" />
            </div>
          ) : null}
        </div>
      </div>
    </PaperCard>
  );
}
