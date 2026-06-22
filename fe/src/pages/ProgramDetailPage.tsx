import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import type { DrillBlock, LessonBlock, PrepBlock, ProgramBlock, ProgramStageDto } from '../api/types';
import { PageHeader } from '../ui/PageHeader';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { ProgressBar } from '../ui/ProgressBar';
import { glyph } from '../ui/glyph';
import { categoryLabel, pointsWord } from '../ui/labels';

/** Деталь программы: путь-таймлайн этапов, одна кнопка «Начать практику». */
export const ProgramDetailPage = observer(function ProgramDetailPage() {
  const store = useStore();
  const { programStore, sessionStore, bootstrapStore } = store;
  const navigate = useNavigate();
  const { programCode } = useParams<{ programCode: string }>();

  useEffect(() => {
    if (programCode) {
      void programStore.loadDetail(programCode);
    }
  }, [programStore, programCode]);

  const detail = programStore.detail;

  const startDrill = async (stageCode: string, block: DrillBlock) => {
    if (!detail || sessionStore.starting) {
      return;
    }
    const id = await sessionStore.start(detail.code, stageCode, block.code);
    if (id) {
      navigate(segmentPath(`attempts/${id}`));
    }
  };

  if (!detail || detail.code !== programCode) {
    return <Spinner label="Загрузка программы…" />;
  }

  const enrolled = detail.enrollment !== null;
  const graduated = detail.enrollment?.status === 'graduated';
  const needsAssessment = bootstrapStore.needsAssessment;

  return (
    <div>
      <PageHeader eyebrow={detail.subtitle} title={detail.title} onBack={() => navigate(segmentPath('programs'))} />

      <PaperCard className="mt-4 p-4">
        <div className="flex items-start gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-yellow-warm/50 text-2xl">{glyph(detail.icon, '🎓')}</div>
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-brown-ink/50">
              {detail.type === 'habit' ? 'Привычка' : 'Курс'} · {categoryLabel(detail.category)}
            </p>
            <p className="mt-1 text-sm font-bold leading-snug">🎯 {detail.outcomePromise}</p>
          </div>
        </div>
        {detail.description ? <p className="mt-2 text-xs text-brown-ink/60">{detail.description}</p> : null}

        {graduated ? (
          <div className="mt-3 rounded-xl bg-sage/20 p-2.5 text-center text-sm font-bold">🎓 Программа пройдена</div>
        ) : !enrolled ? (
          needsAssessment ? (
            <PqButton block variant="secondary" className="mt-3" onClick={() => navigate(segmentPath('assessment'))}>
              Сначала пройдите ассессмент
            </PqButton>
          ) : (
            <PqButton
              block
              className="mt-3"
              loading={programStore.enrolling}
              onClick={() =>
                void programStore.enroll(detail.code).then((ok) => {
                  if (ok) {
                    void store.invalidate('bootstrap');
                  }
                })
              }
            >
              Начать программу
            </PqButton>
          )
        ) : null}
      </PaperCard>

      <h3 className="mt-5 text-sm font-extrabold uppercase tracking-wide text-brown-ink/55">Путь</h3>
      <div className="mt-3">
        {detail.stages.map((stage, i) => (
          <StageNode
            key={stage.code}
            stage={stage}
            index={i}
            isLast={i === detail.stages.length - 1}
            enrolled={enrolled}
            starting={sessionStore.starting}
            onStartDrill={(block) => void startDrill(stage.code, block)}
          />
        ))}
      </div>
    </div>
  );
});

function nextDrill(stage: ProgramStageDto): DrillBlock | null {
  for (const b of stage.blocks) {
    if (b.type === 'drill' && !b.done) {
      return b;
    }
  }
  return null;
}

function StageNode({
  stage,
  index,
  isLast,
  enrolled,
  starting,
  onStartDrill,
}: {
  stage: ProgramStageDto;
  index: number;
  isLast: boolean;
  enrolled: boolean;
  starting: boolean;
  onStartDrill: (block: DrillBlock) => void;
}) {
  const open = stage.isCurrent && !stage.locked;
  const drill = open ? nextDrill(stage) : null;

  const nodeTone = stage.graduated
    ? 'border-sage bg-sage text-primary-foreground'
    : stage.isCurrent
      ? 'border-orange-reward bg-orange-reward text-primary-foreground'
      : 'border-border bg-parchment text-brown-ink/50';

  return (
    <div className="relative flex gap-3">
      {/* Рельса таймлайна */}
      <div className="flex flex-col items-center">
        <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold ${nodeTone}`}>
          {stage.graduated ? '✓' : stage.locked ? '🔒' : index + 1}
        </div>
        {!isLast ? <div className={`mt-1 w-0.5 flex-1 ${stage.graduated ? 'bg-sage/50' : 'bg-border'}`} /> : null}
      </div>

      {/* Контент этапа */}
      <div className={`min-w-0 flex-1 ${isLast ? '' : 'pb-4'}`}>
        <div className="flex items-center gap-2">
          <h4 className={`text-sm font-bold leading-tight ${stage.locked && !stage.graduated ? 'text-brown-ink/45' : ''}`}>{stage.title}</h4>
          {stage.isCurrent && !stage.graduated ? (
            <span className="shrink-0 rounded-full bg-orange-reward px-2 py-0.5 text-[10px] font-extrabold text-primary-foreground">сейчас</span>
          ) : null}
        </div>

        {open ? (
          <div className="mt-2 rounded-2xl border-2 border-orange-reward/30 bg-yellow-warm/10 p-3">
            {stage.description ? <p className="text-xs text-brown-ink/60">{stage.description}</p> : null}
            <div className="mt-2 space-y-2">
              {stage.blocks.map((block) => (
                <BlockRow key={block.code} block={block} />
              ))}
            </div>
            {drill ? (
              <PqButton block className="mt-3" loading={starting} disabled={!enrolled} onClick={() => onStartDrill(drill)}>
                Начать практику
              </PqButton>
            ) : (
              <p className="mt-3 rounded-xl bg-sage/15 p-2.5 text-center text-xs font-bold">Все действия этапа освоены 🎉</p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BlockRow({ block }: { block: ProgramBlock }) {
  const expandable = block.type === 'lesson' || block.type === 'prep';
  const [expanded, setExpanded] = useState(false);
  const isDrill = block.type === 'drill';
  const mastery = isDrill ? block.mastery ?? null : null;

  return (
    <div className={`rounded-xl border-2 p-2.5 ${block.done ? 'border-sage/40 bg-sage/10' : 'border-border bg-ivory'}`}>
      <button
        type="button"
        onClick={expandable ? () => setExpanded((v) => !v) : undefined}
        className={`flex w-full items-center gap-2 text-left ${expandable ? '' : 'cursor-default'}`}
        aria-expanded={expandable ? expanded : undefined}
      >
        <span className="text-sm">{block.done ? '✅' : blockIcon(block.type)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{block.title}</p>
          <p className="truncate text-[11px] text-brown-ink/55">{blockSubtitle(block)}</p>
        </div>
        {expandable ? <span className="shrink-0 text-[11px] text-brown-ink/40">{expanded ? 'свернуть ▲' : 'читать ▼'}</span> : null}
      </button>

      {mastery ? (
        <div className="mt-2 flex items-center gap-2">
          <ProgressBar percent={Math.min(100, Math.round((100 * mastery.calmDays) / mastery.target))} className="flex-1" height="h-1.5" />
          <span className="shrink-0 text-[10px] font-extrabold text-brown-ink/50">{mastery.calmDays}/{mastery.target} дн.</span>
        </div>
      ) : null}

      {expandable && expanded ? <div className="mt-2.5 border-t border-border/60 pt-2.5">{blockDetail(block)}</div> : null}
    </div>
  );
}

function blockIcon(type: ProgramBlock['type']): string {
  return type === 'lesson' ? '📖' : type === 'prep' ? '🧰' : type === 'log' ? '📝' : '🐾';
}

function blockSubtitle(block: ProgramBlock): string {
  if (block.type === 'lesson') {
    return 'Урок — нажмите, чтобы прочитать';
  }
  if (block.type === 'prep') {
    const count = block.items?.length ?? 0;
    return `Подготовка · ${count} ${pointsWord(count)}`;
  }
  if (block.type === 'log') {
    return block.prompt ?? 'Наблюдение и запись';
  }
  return block.objective;
}

function blockDetail(block: ProgramBlock) {
  if (block.type === 'lesson') {
    return <LessonDetail block={block} />;
  }
  if (block.type === 'prep') {
    return <PrepDetail block={block} />;
  }
  return null;
}

function LessonDetail({ block }: { block: LessonBlock }) {
  return (
    <div className="space-y-2.5 text-xs text-brown-ink/80">
      {block.body ? <p className="leading-relaxed">{block.body}</p> : null}
      {block.key_points && block.key_points.length > 0 ? (
        <ul className="space-y-1">
          {block.key_points.map((k) => (
            <li key={k} className="flex gap-1.5"><span className="text-sage">•</span><span>{k}</span></li>
          ))}
        </ul>
      ) : null}
      {block.scripts && block.scripts.length > 0 ? (
        <div className="rounded-lg bg-yellow-warm/30 p-2.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-brown-ink/50">Что сказать</p>
          {block.scripts.map((sc) => (
            <p key={sc} className="mt-1 italic">«{sc}»</p>
          ))}
        </div>
      ) : null}
      {(block.do?.length || block.dont?.length) ? (
        <div className="space-y-1.5">
          {block.do?.map((d) => (
            <p key={d} className="flex gap-1.5"><span className="text-sage">✓</span><span>{d}</span></p>
          ))}
          {block.dont?.map((d) => (
            <p key={d} className="flex gap-1.5"><span className="text-coral">✕</span><span>{d}</span></p>
          ))}
        </div>
      ) : null}
      {block.body_language && block.body_language.length > 0 ? (
        <div className="rounded-lg border border-dashed border-border p-2.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-brown-ink/50">Язык тела</p>
          <ul className="mt-1 space-y-1">{block.body_language.map((b) => <li key={b}>🐾 {b}</li>)}</ul>
        </div>
      ) : null}
    </div>
  );
}

function PrepDetail({ block }: { block: PrepBlock }) {
  return (
    <div className="space-y-2 text-xs text-brown-ink/80">
      {block.intro ? <p>{block.intro}</p> : null}
      {block.items && block.items.length > 0 ? (
        <ul className="space-y-1.5">
          {block.items.map((it) => (
            <li key={it} className="flex items-start gap-2">
              <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded border border-border text-[8px]">☐</span>
              <span>{it}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
