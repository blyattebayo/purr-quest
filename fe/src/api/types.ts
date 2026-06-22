/** Конверт ответа ядра: контроллеры отдают PluginResponse::json(['data' => ...]). */
export type ApiEnvelope<T> = { data: T };

export type PetDto = {
  id: number;
  name: string;
  avatar: string | null;
  age: string | null;
  personality: string[];
  goals: string[];
  isActive: boolean;
};

export type PetInput = {
  name: string;
  avatar?: string | null;
  age?: string | null;
  personality?: string[];
  goals?: string[];
};

export type WeekDay = { date: string; weekday: number; done: boolean };

export type ProgressionSummary = {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  streakDays: number;
  longestStreakDays: number;
  weekActivity: WeekDay[];
};

export type ProgressionSummaryDto = ProgressionSummary | null;

export type FeatureFlags = {
  canManageContent: boolean;
};

export type SessionDifficulty = 'easy' | 'medium' | 'hard';
export type ProgramType = 'course' | 'habit';
export type BlockType = 'lesson' | 'prep' | 'drill' | 'log';

export type MicroStep = { text: string; example?: string };
export type BlockMastery = { calmDays: number; target: number };

export type LessonBlock = {
  type: 'lesson';
  code: string;
  title: string;
  body?: string;
  key_points?: string[];
  scripts?: string[];
  do?: string[];
  dont?: string[];
  body_language?: string[];
  media?: { type: string; src: string; caption?: string }[];
  done?: boolean;
};

export type PrepBlock = {
  type: 'prep';
  code: string;
  title: string;
  intro?: string;
  items?: string[];
  gate?: Record<string, unknown>;
  done?: boolean;
};

export type DrillBlock = {
  type: 'drill';
  code: string;
  title: string;
  objective: string;
  micro_steps: MicroStep[];
  reward_marker?: string;
  timer_seconds?: number | null;
  mastery_target?: number;
  stop_signals?: string[];
  affects_metrics?: Record<string, unknown>[];
  tip?: string;
  difficulty?: SessionDifficulty;
  base_xp?: number;
  easier_code?: string;
  harder_code?: string;
  done?: boolean;
  mastery?: BlockMastery;
};

export type LogBlock = {
  type: 'log';
  code: string;
  title: string;
  prompt?: string;
  fields?: Record<string, unknown>[];
  done?: boolean;
};

export type ProgramBlock = LessonBlock | PrepBlock | DrillBlock | LogBlock;

/** Реакция питомца на квест — тонкий сигнал для наград/адаптации. */
export type QuestOutcome = 'calm' | 'cautious' | 'refused' | 'stressed';

/** Адаптивная подсказка на следующий раз. */
export type Coaching = {
  recommendation: 'easier' | 'harder' | 'mastered' | 'slow_down' | 'keep';
  nextCode: string | null;
  nextTitle: string | null;
  reason: string;
};

export type AttemptStatus = 'running' | 'completed' | 'safe_stop' | 'failed';
export type ClientResult = 'completed' | 'safeStop' | 'failed';

/** Тело запроса финиша: реакция питомца (outcome) и/или явный result. */
export type FinishAttemptInput = {
  result?: ClientResult;
  outcome?: QuestOutcome;
  repsDone?: number;
  journalNote?: string;
};

export type AttemptDto = {
  id: number;
  programCode: string;
  stageCode: string;
  blockCode: string;
  status: AttemptStatus;
  difficulty: SessionDifficulty;
  result: AttemptStatus | null;
  awardedXp: number | null;
  startedAt: string | null;
  finishedAt: string | null;
  journalNote?: string | null;
  outcome?: QuestOutcome | null;
  repsDone?: number | null;
};

export type AttemptHistoryDto = AttemptDto & {
  sessionTitle: string;
  petId: number | null;
};

export type UnlockedSticker = { code: string; title: string; emoji: string };

// --- Программы (Ф2) ---

export type EnrollmentStatus = 'active' | 'graduated';

export type EnrollmentDto = {
  programCode: string;
  programTitle?: string | null;
  programIcon?: string | null;
  programType?: ProgramType | null;
  status: EnrollmentStatus;
  currentStageCode: string | null;
  startedAt: string | null;
  graduatedAt: string | null;
};

/** Карточка программы в каталоге со сводкой записи активного питомца. */
export type ProgramSummaryDto = {
  code: string;
  type: ProgramType;
  category: string;
  title: string;
  subtitle: string;
  outcomePromise: string;
  goalCodes: string[];
  durationWeeks: number;
  difficulty: string;
  icon: string;
  order: number;
  enrollment: EnrollmentDto | null;
  stagesTotal: number;
  stagesGraduated: number;
  stageNumber: number;
  progressPct: number;
};

export type ProgramStageDto = {
  code: string;
  title: string;
  description: string;
  order: number;
  blocks: ProgramBlock[];
  completedBlockCodes: string[];
  graduated: boolean;
  locked: boolean;
  isCurrent: boolean;
};

export type ProgramDetailDto = {
  code: string;
  type: ProgramType;
  category: string;
  title: string;
  subtitle: string;
  description: string;
  outcomePromise: string;
  goalCodes: string[];
  durationWeeks: number;
  difficulty: string;
  icon: string;
  order: number;
  enrollment: EnrollmentDto | null;
  stages: ProgramStageDto[];
};

/** «План питомца» — ведущая активная программа и следующий шаг. */
export type PlanDto = {
  programCode: string;
  programTitle: string;
  programIcon: string;
  programType: ProgramType;
  stageCode: string;
  stageTitle: string;
  progressPct: number;
  stageNumber: number;
  stagesTotal: number;
  nextAction:
    | { type: 'drill'; programCode: string; stageCode: string; block: DrillBlock }
    | null;
};

/** Карточка фоновой привычки на Home: дрилл дня + флаг «сделано сегодня». */
export type HabitCard = {
  programCode: string;
  programTitle: string;
  programIcon: string;
  stageCode: string | null;
  doneToday: boolean;
  drill: DrillBlock | null;
};

/** Событие выпуска этапа/программы (для празднования). */
export type GraduationEvent = {
  type: 'stage' | 'program';
  programCode: string;
  stageCode?: string;
  title: string;
};

// --- Ассессмент (Ф3) ---

export type AssessmentOption = { value: string; label: string };
export type AssessmentQuestion = {
  code: string;
  type: 'single' | 'multi';
  title: string;
  options: AssessmentOption[];
};

export type DerivedProfile = {
  fear_level: number;
  sociability: number;
  energy: number;
  problem_flags: string[];
  age_stage: string | null;
  handling_sensitivity?: number;
  environment_stress?: number;
  resource_risk?: number;
  training_readiness?: number;
  medical_red_flags?: string[];
  recommended_pace?: 'slow' | 'normal' | 'active';
};

export type AssessmentGuidance = {
  pace: 'slow' | 'normal' | 'active';
  paceLabel: string;
  nextStep: string;
  warnings: string[];
  coverageNotes: string[];
};

/** Программа в рекомендациях ассессмента (сводка + флаг ведущей). */
export type RecommendedProgram = {
  code: string;
  type: ProgramType;
  category: string;
  title: string;
  subtitle: string;
  outcomePromise: string;
  goalCodes: string[];
  durationWeeks: number;
  difficulty: string;
  icon: string;
  order: number;
  isLead: boolean;
  motivation?: string;
  pathPreview?: { code: string; title: string; description: string; blocksCount: number }[];
};

export type AssessmentResult = {
  petId: number;
  derivedProfile: DerivedProfile;
  recommendedPrograms: RecommendedProgram[];
  leadProgramCode: string | null;
  leadEnrollment: EnrollmentDto | null;
  guidance?: AssessmentGuidance;
};

/** Ответы ассессмента: код вопроса → значение (single) или список (multi). */
export type AssessmentAnswers = Record<string, string | string[]>;

// --- Метрики / видимый результат (Ф4) ---

export type MetricMeta = { code: string; label: string; direction: 'up' | 'down'; emoji: string };

export type MetricSummary = {
  code: string;
  label: string;
  direction: 'up' | 'down';
  emoji: string;
  current: number;
  first: number;
  delta: number;
  points: number[];
};

export type MetricsPayload = { catalog: MetricMeta[]; metrics: MetricSummary[] };

export type ReportProgram = { title: string; status: EnrollmentStatus; stagesTotal: number; stagesGraduated: number; stageNumber: number };
export type ReportAttempt = {
  sessionTitle: string;
  outcome: QuestOutcome | null;
  result: AttemptStatus | null;
  finishedAt: string | null;
  note: string | null;
};

export type ReportDto = {
  pet: PetDto;
  generatedAt: string;
  derivedProfile: DerivedProfile | null;
  metrics: MetricSummary[];
  programs: ReportProgram[];
  recentAttempts: ReportAttempt[];
  stressedRecent: number;
};

export type FinishResponse = {
  result: AttemptStatus;
  xp: number;
  outcome: QuestOutcome | null;
  coaching: Coaching | null;
  masteredDrill: boolean;
  graduated: GraduationEvent[];
  unlocked: UnlockedSticker[];
  attempt: AttemptDto;
};

export type AchievementDto = {
  code: string;
  title: string;
  emoji: string;
  description: string;
  category: string;
  earned: boolean;
  earnedAt: string | null;
};

export type BootstrapPayload = {
  user: { id: number; email: string; name?: string | null };
  pets: PetDto[];
  activePetId: number | null;
  plan: PlanDto | null;
  habits: HabitCard[];
  needsAssessment: boolean;
  progression: ProgressionSummaryDto;
  featureFlags: FeatureFlags;
};

export type AuthUser = { id: number; email: string; name?: string | null; emailVerified?: boolean; capabilities?: string[] };
export type LoginInput = { email: string; password: string };
export type RegisterInput = { name?: string; email: string; password: string };
export type ResetPasswordInput = { email: string; token: string; password: string; password_confirmation: string };
export type LoginResponse = { user: AuthUser };

export type PetProfileDto = {
  pet: PetDto;
  progression: ProgressionSummary;
  achievements: AchievementDto[];
  recentAttempts: AttemptHistoryDto[];
};
