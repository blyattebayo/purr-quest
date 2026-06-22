import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import type { AssessmentAnswers, AssessmentOption, AssessmentResult, DerivedProfile, RecommendedProgram } from '../api/types';
import { PageHeader } from '../ui/PageHeader';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';
import { ProgressBar } from '../ui/ProgressBar';
import { Spinner } from '../ui/Spinner';
import { Sticker } from '../ui/Sticker';
import { glyph } from '../ui/glyph';
import { blocksWord } from '../ui/labels';

export function assessmentProgressPercent(step: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round(((step + 1) / total) * 100);
}

function isNoneOption(option: AssessmentOption): boolean {
  return option.value === 'none' || option.label.toLocaleLowerCase('ru-RU').includes('ничего');
}

export function nextMultiSelection(options: AssessmentOption[], current: string[], value: string): string[] {
  const selectedOption = options.find((option) => option.value === value);
  const noneOption = options.find(isNoneOption);

  if (selectedOption && noneOption && selectedOption.value === noneOption.value) {
    return current.includes(value) ? [] : [value];
  }

  const withoutNone = noneOption ? current.filter((item) => item !== noneOption.value) : current;
  return withoutNone.includes(value) ? withoutNone.filter((item) => item !== value) : [...withoutNone, value];
}

/**
 * Онбординг-ассессмент: пошаговый опросник → персональный план (профиль +
 * рекомендованные программы с авто-записью ведущей). Знакомит приложение с котом.
 */
export const AssessmentPage = observer(function AssessmentPage() {
  const { assessmentStore, petStore, bootstrapStore } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<AssessmentAnswers>({});

  useEffect(() => {
    void assessmentStore.loadQuestions();
  }, [assessmentStore]);

  const petId = petStore.activePet?.id ?? null;
  const questions = assessmentStore.questions;
  const result = assessmentStore.result;

  const goHome = () => {
    assessmentStore.clearResult();
    void bootstrapStore.load();
    navigate(segmentPath(''));
  };

  if (result) {
    return <ResultView result={result} onDone={goHome} onOpenProgram={(c) => { assessmentStore.clearResult(); void bootstrapStore.load(); navigate(segmentPath(`programs/${c}`)); }} />;
  }

  if (assessmentStore.loadingQuestions || questions.length === 0) {
    return <Spinner label="Загрузка опросника…" />;
  }

  const q = questions[step];
  const isMulti = q.type === 'multi';
  const current = answers[q.code];
  const selectedValues = isMulti ? (Array.isArray(current) ? current : []) : current ? [current as string] : [];
  const answered = selectedValues.length > 0;
  const isLast = step === questions.length - 1;

  const choose = (value: string) => {
    setAnswers((prev) => {
      if (isMulti) {
        const list = Array.isArray(prev[q.code]) ? (prev[q.code] as string[]) : [];
        const next = nextMultiSelection(q.options, list, value);
        return { ...prev, [q.code]: next };
      }
      return { ...prev, [q.code]: value };
    });
  };

  const next = () => {
    if (isLast) {
      if (petId !== null) {
        void assessmentStore.submit(petId, answers);
      }
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <div>
      <PageHeader
        eyebrow={`Шаг ${step + 1} из ${questions.length}`}
        title="Расскажите о коте"
        onBack={step === 0 ? undefined : () => setStep((s) => s - 1)}
      />

      <ProgressBar percent={assessmentProgressPercent(step, questions.length)} className="mt-4" />

      <h2 className="mt-6 text-xl font-bold">{q.title}</h2>
      {isMulti ? <p className="mt-1 text-xs text-brown-ink/55">Можно выбрать несколько</p> : null}

      <div className="mt-4 space-y-3">
        {q.options.map((opt) => {
          const on = selectedValues.includes(opt.value);
          return (
            <button
              key={opt.value}
              onClick={() => choose(opt.value)}
              aria-pressed={on}
              className={`flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                on ? 'border-orange-reward bg-yellow-warm/30' : 'border-border bg-ivory hover:border-orange-reward/40'
              }`}
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[11px] font-extrabold ${
                  on ? 'border-orange-reward bg-orange-reward text-primary-foreground' : 'border-border bg-parchment'
                }`}
              >
                {on ? '✓' : ''}
              </span>
              <span className="text-sm font-bold">{opt.label}</span>
            </button>
          );
        })}
      </div>

      <PqButton block className="mt-6" disabled={!answered} loading={assessmentStore.submitting} onClick={next}>
        {isLast ? 'Собрать план' : 'Далее'}
      </PqButton>
    </div>
  );
});

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/55">
        <span>{label}</span>
        <span>{value}/10</span>
      </div>
      <ProgressBar percent={value * 10} className="mt-1" />
    </div>
  );
}

const PROBLEM_LABELS: Record<string, string> = {
  litterbox: 'Лоток / метки',
  aggression: 'Агрессия',
  play_biting: 'Кусает в игре',
  fear_aggression: 'Страховая агрессия',
  handling_aggression: 'Защита от рук',
  scratching: 'Царапанье',
  stress: 'Тревожность',
};

const MEDICAL_FLAG_LABELS: Record<string, string> = {
  blood: 'кровь',
  straining: 'частые попытки без результата',
  pain: 'боль',
  sudden_change: 'резкое изменение',
};

function optionalScale(value: number | undefined): number {
  return typeof value === 'number' ? value : 0;
}

function ResultView({
  result,
  onDone,
  onOpenProgram,
}: {
  result: AssessmentResult;
  onDone: () => void;
  onOpenProgram: (code: string) => void;
}) {
  const p: DerivedProfile = result.derivedProfile;
  const guidance = result.guidance;
  const medicalFlags = p.medical_red_flags ?? [];

  return (
    <div>
      <PageHeader eyebrow="Готово!" title="Персональный план" />

      <PaperCard tape className="mt-5 p-5">
        <p className="text-sm font-bold">Портрет питомца</p>
        <div className="mt-3 space-y-3">
          <Bar label="Тревожность" value={p.fear_level} />
          <Bar label="Общительность" value={p.sociability} />
          <Bar label="Энергия" value={p.energy} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <MiniScore label="Руки и уход" value={optionalScale(p.handling_sensitivity)} />
          <MiniScore label="Среда" value={optionalScale(p.environment_stress)} />
          <MiniScore label="Ресурсы" value={optionalScale(p.resource_risk)} />
          <MiniScore label="Готовность" value={optionalScale(p.training_readiness)} />
        </div>
        {p.problem_flags.length > 0 ? (
          <div className="mt-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/50">Особое внимание</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {p.problem_flags.map((f) => (
                <span key={f} className="rounded-full bg-coral/15 px-2 py-0.5 text-[11px] font-bold text-brown-ink/80">
                  {PROBLEM_LABELS[f] ?? f}
                </span>
              ))}
            </div>
          </div>
        ) : null}
        {medicalFlags.length > 0 ? (
          <div className="mt-3 rounded-2xl bg-coral/10 p-3 text-xs font-bold text-brown-ink/75">
            Важно: отмечены медицинские признаки ({medicalFlags.map((f) => MEDICAL_FLAG_LABELS[f] ?? f).join(', ')}). Тренировки не заменяют ветеринара.
          </div>
        ) : null}
      </PaperCard>

      {guidance ? (
        <PaperCard className="mt-4 p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/50">Темп маршрута</p>
          <div className="mt-2 flex items-center gap-2">
            <Sticker color={guidance.pace === 'slow' ? 'orange' : 'sage'} rotate={-2} className="!px-2 !py-0.5 !text-[10px]">
              {guidance.paceLabel}
            </Sticker>
            <p className="text-sm font-bold">{guidance.nextStep}</p>
          </div>
          {guidance.warnings.length > 0 ? (
            <div className="mt-3 space-y-1.5">
              {guidance.warnings.map((warning) => (
                <p key={warning} className="rounded-xl bg-coral/10 p-2 text-xs font-bold text-brown-ink/75">{warning}</p>
              ))}
            </div>
          ) : null}
          {guidance.coverageNotes.length > 0 ? (
            <div className="mt-3 space-y-1.5">
              {guidance.coverageNotes.map((note) => (
                <p key={note} className="rounded-xl bg-yellow-warm/30 p-2 text-xs font-bold text-brown-ink/70">{note}</p>
              ))}
            </div>
          ) : null}
        </PaperCard>
      ) : null}

      <h3 className="mt-6 text-base font-bold">Рекомендуем начать с этого</h3>
      <div className="mt-3 space-y-3">
        {result.recommendedPrograms.map((program) => (
          <RecommendedCard key={program.code} program={program} onOpen={() => onOpenProgram(program.code)} />
        ))}
      </div>

      <PqButton block className="mt-6" onClick={onDone}>
        Перейти к плану
      </PqButton>
    </div>
  );
}

function MiniScore({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-ivory/70 p-2">
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/45">{label}</p>
      <p className="mt-0.5 text-sm font-bold">{value}/10</p>
    </div>
  );
}

function RecommendedCard({ program, onOpen }: { program: RecommendedProgram; onOpen: () => void }) {
  return (
    <PaperCard className={`p-4 ${program.isLead ? 'border-2 border-orange-reward/40 bg-yellow-warm/20' : ''}`} onClick={onOpen}>
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-yellow-warm/50 text-2xl">{glyph(program.icon, '🎓')}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 font-bold leading-tight">{program.title}</p>
            {program.isLead ? (
              <Sticker color="orange" rotate={4} className="shrink-0 !px-2 !py-0.5 !text-[10px]">ведущая</Sticker>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-brown-ink/60">🎯 {program.outcomePromise}</p>
        </div>
      </div>
      {program.motivation ? (
        <p className="mt-3 rounded-2xl bg-ivory/70 p-3 text-xs font-bold text-brown-ink/70">{program.motivation}</p>
      ) : null}
      {program.pathPreview && program.pathPreview.length > 0 ? (
        <div className="mt-3 space-y-1.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/55">Предпросмотр пути</p>
          {program.pathPreview.map((stage, index) => (
            <div key={stage.code} className="flex items-start gap-2 rounded-xl bg-parchment/70 p-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-yellow-warm text-[10px] font-extrabold">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold">{stage.title}</p>
                <p className="text-[11px] text-brown-ink/60">{stage.description} · {stage.blocksCount} {blocksWord(stage.blocksCount)}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </PaperCard>
  );
}
