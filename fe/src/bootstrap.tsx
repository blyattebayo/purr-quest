import { createStubHost, loadValidationConstraintsFromApi, type PluginHttp } from '@polymorph/plugin-sdk';
import { PLUGIN_MOUNT_PATH } from './app/paths';
import { mount } from './entry';

// Демо-данные для автономного режима (npm run dev), чтобы видеть реальную
// вёрстку без хоста. В проде данные приходят от ядра.
const demoProgression = {
  level: 4,
  totalXp: 220,
  currentLevelXp: 175,
  nextLevelXp: 300,
  streakDays: 7,
  longestStreakDays: 9,
  weekActivity: [
    { date: '2026-06-15', weekday: 1, done: true },
    { date: '2026-06-16', weekday: 2, done: false },
    { date: '2026-06-17', weekday: 3, done: false },
    { date: '2026-06-18', weekday: 4, done: true },
    { date: '2026-06-19', weekday: 5, done: true },
    { date: '2026-06-20', weekday: 6, done: true },
    { date: '2026-06-21', weekday: 7, done: false },
  ],
};

const demoPets = [
  { id: 1, name: 'Мурзик', avatar: '🐱', age: '3 года', personality: ['любопытный', 'любит еду'], goals: ['walk', 'commands'], isActive: true },
  { id: 2, name: 'Барсик', avatar: '🐈‍⬛', age: '1 год', personality: ['застенчивый'], goals: ['routine'], isActive: false },
];

const demoBootstrap = {
  user: { id: 1, email: 'dev@local', name: 'Алекс' },
  pets: demoPets,
  activePetId: 1,
  plan: {
    programCode: 'carrier_friends',
    programTitle: 'Дружим с переноской',
    programIcon: 'basket',
    programType: 'course',
    stageCode: 'carrier_home',
    stageTitle: 'Переноска — это мебель',
    stageNumber: 1,
    stagesTotal: 3,
    progressPct: 22,
    nextAction: {
      type: 'drill',
      programCode: 'carrier_friends',
      stageCode: 'carrier_home',
      block: {
        type: 'drill',
        code: 'carrier_voluntary_entry',
        title: 'Добровольный вход',
        objective: 'Кот сам заходит хотя бы передними лапами в переноску.',
        micro_steps: [{ text: 'Положите лакомство у входа.' }, { text: 'Дождитесь добровольного шага внутрь.' }],
        timer_seconds: 360,
        mastery_target: 3,
        mastery: { calmDays: 1, target: 3 },
        stop_signals: ['прижатые уши', 'уходит от переноски'],
        difficulty: 'easy',
        base_xp: 16,
      },
    },
  },
  habits: [{
    programCode: 'daily_ritual', programTitle: 'Ежедневный ритуал', programIcon: 'candle', stageCode: 'daily_ritual_loop', doneToday: false,
    drill: { type: 'drill', code: 'daily_calm_ritual', title: '10 минут спокойного ритуала', objective: 'Короткий предсказуемый контакт без принуждения.', micro_steps: [{ text: 'Начните в одно и то же время.' }], timer_seconds: 600, mastery_target: 1, stop_signals: ['кот уходит'], difficulty: 'easy', base_xp: 12 },
  }],
  needsAssessment: true,
  progression: demoProgression,
  featureFlags: { canManageContent: true },
};

// Состояние dev-демо: пройден ли ассессмент (чтобы гейт реально снимался в превью).
let assessmentDone = false;

const demoQuestions = [
  { code: 'temperament', type: 'single', title: 'Какой характер у кошки?', options: [
    { value: 'calm', label: 'Спокойный' }, { value: 'curious', label: 'Любопытный' }, { value: 'shy', label: 'Пугливый' }, { value: 'energetic', label: 'Энергичный' },
  ] },
  { code: 'new_things', type: 'single', title: 'Как реагирует на новое — звуки, гостей?', options: [
    { value: 'calm', label: 'Спокойно изучает' }, { value: 'wary', label: 'Настораживается' }, { value: 'hides', label: 'Прячется' }, { value: 'panics', label: 'Паникует' },
  ] },
  { code: 'concerns', type: 'multi', title: 'Что сейчас беспокоит?', options: [
    { value: 'none', label: 'Ничего особенного' }, { value: 'litterbox', label: 'Лоток / метки' }, { value: 'aggression', label: 'Агрессия / укусы' }, { value: 'stress', label: 'Тревожность' },
  ] },
  { code: 'goals', type: 'multi', title: 'Чего хотите достичь?', options: [
    { value: 'walk', label: 'Спокойный выгул' }, { value: 'commands', label: 'Команды' }, { value: 'routine', label: 'Ежедневные ритуалы' }, { value: 'behavior', label: 'Поведение и связь' },
  ] },
];

const demoAssessmentResult = {
  petId: 1,
  derivedProfile: { fear_level: 6, sociability: 5, energy: 6, problem_flags: ['stress'], age_stage: 'young' },
  recommendedPrograms: [
    { code: 'carrier_friends', type: 'course', category: 'travel', title: 'Дружим с переноской', subtitle: 'за 2 недели', outcomePromise: 'Кот добровольно заходит в переноску и спокойно едет.', goalCodes: ['walk', 'travel'], durationWeeks: 2, difficulty: 'easy', icon: 'basket', order: 1, isLead: true, motivation: 'Переноска нужна как безопасное укрытие.', pathPreview: [{ code: 'carrier_home', title: 'Переноска — это мебель', description: 'Кот сам решает зайти.', blocksCount: 3 }] },
    { code: 'daily_ritual', type: 'habit', category: 'routine', title: 'Ежедневный ритуал', subtitle: 'каждый день', outcomePromise: 'Стабильный ритуал и единые правила в семье.', goalCodes: ['routine', 'behavior'], durationWeeks: 0, difficulty: 'easy', icon: 'candle', order: 3, isLead: false },
  ],
  leadProgramCode: 'carrier_friends',
  leadEnrollment: { programCode: 'carrier_friends', programTitle: 'Дружим с переноской', programIcon: 'basket', programType: 'course', status: 'active', currentStageCode: 'carrier_home', startedAt: '2026-06-15T08:00:00Z', graduatedAt: null },
};

const demoMetrics = {
  catalog: [
    { code: 'carrier_calmness', label: 'Спокойствие к переноске', direction: 'up', emoji: '🧺' },
    { code: 'stress_tolerance', label: 'Стрессоустойчивость', direction: 'up', emoji: '🌿' },
    { code: 'sociability', label: 'Общительность', direction: 'up', emoji: '🤝' },
  ],
  metrics: [
    { code: 'carrier_calmness', label: 'Спокойствие к переноске', direction: 'up', emoji: '🧺', current: 6, first: 3, delta: 3, points: [3, 4, 4, 5, 6] },
    { code: 'stress_tolerance', label: 'Стрессоустойчивость', direction: 'up', emoji: '🌿', current: 5, first: 4, delta: 1, points: [4, 4, 5, 5] },
    { code: 'sociability', label: 'Общительность', direction: 'up', emoji: '🤝', current: 5, first: 5, delta: 0, points: [5, 5, 5] },
  ],
};

const demoReport = {
  pet: demoPets[0],
  generatedAt: '2026-06-15T09:00:00Z',
  derivedProfile: { fear_level: 6, sociability: 5, energy: 6, problem_flags: ['stress'], age_stage: 'young' },
  metrics: demoMetrics.metrics,
  programs: [{ title: 'Дружим с переноской', status: 'active', stagesTotal: 3, stagesGraduated: 0, stageNumber: 1 }],
  recentAttempts: [
    { sessionTitle: 'Спокойная шлейка', outcome: 'calm', result: 'completed', finishedAt: '2026-06-14T08:05:00Z', note: 'Подошёл два раза спокойно.' },
    { sessionTitle: 'Переноска как безопасная зона', outcome: 'cautious', result: 'completed', finishedAt: '2026-06-13T08:05:00Z', note: null },
  ],
  stressedRecent: 1,
};

const demoPrograms = [
  { code: 'carrier_friends', type: 'course', category: 'travel', title: 'Дружим с переноской', subtitle: 'за 2 недели', outcomePromise: 'Кот добровольно заходит в переноску и спокойно едет.', goalCodes: ['walk', 'travel'], durationWeeks: 2, difficulty: 'easy', icon: 'basket', order: 1,
    enrollment: { programCode: 'carrier_friends', programTitle: 'Дружим с переноской', programIcon: 'basket', programType: 'course', status: 'active', currentStageCode: 'carrier_home', startedAt: '2026-06-13T08:00:00Z', graduatedAt: null }, stagesTotal: 3, stagesGraduated: 0, stageNumber: 1, progressPct: 22 },
  { code: 'home_bond', type: 'course', category: 'behavior', title: 'Связь и спокойствие дома', subtitle: 'без давления', outcomePromise: 'Семья одинаково реагирует на стоп-сигнал.', goalCodes: ['commands'], durationWeeks: 2, difficulty: 'easy', icon: 'home', order: 2,
    enrollment: null, stagesTotal: 3, stagesGraduated: 0, stageNumber: 1, progressPct: 0 },
  { code: 'daily_ritual', type: 'habit', category: 'routine', title: 'Ежедневный ритуал', subtitle: 'каждый день', outcomePromise: 'Стабильный спокойный ритуал.', goalCodes: ['routine'], durationWeeks: 0, difficulty: 'easy', icon: 'candle', order: 3,
    enrollment: { programCode: 'daily_ritual', programTitle: 'Ежедневный ритуал', programIcon: 'candle', programType: 'habit', status: 'active', currentStageCode: 'daily_ritual_loop', startedAt: '2026-06-15T08:00:00Z', graduatedAt: null }, stagesTotal: 1, stagesGraduated: 0, stageNumber: 1, progressPct: 40 },
];

const demoProgramDetail = {
  code: 'carrier_friends', type: 'course', category: 'travel', title: 'Дружим с переноской', subtitle: 'за 2 недели',
  description: 'Превращаем переноску из источника стресса в безопасное место и готовимся к спокойной поездке.',
  outcomePromise: 'Кот добровольно заходит в переноску и спокойно переносит короткую поездку.',
  goalCodes: ['walk', 'travel'], durationWeeks: 2, difficulty: 'easy', icon: 'basket', order: 1,
  enrollment: { programCode: 'carrier_friends', programTitle: 'Дружим с переноской', programIcon: 'basket', programType: 'course', status: 'active', currentStageCode: 'carrier_home', startedAt: '2026-06-13T08:00:00Z', graduatedAt: null },
  stages: [
    { code: 'carrier_home', title: 'Переноска — это мебель', description: 'Кот сам решает зайти.', order: 1, completedBlockCodes: ['carrier_home_lesson', 'carrier_home_prep'], graduated: false, locked: false, isCurrent: true,
      blocks: [
        { type: 'lesson', code: 'carrier_home_lesson', title: 'Почему переноска должна жить дома', body: 'Если переноска появляется только перед ветеринаром, она становится сигналом тревоги. Цель — сделать её обычным безопасным укрытием.', key_points: ['Переноска стоит открытой', 'Кот сам решает подойти'], scripts: ['Можешь просто посмотреть'], do: ['Снять дверцу', 'Положить плед'], dont: ['Не сажать руками', 'Не закрывать в первый день'], body_language: ['интерес: нюхает, тянется', 'стоп: уходит, прижимает уши'], done: true },
        { type: 'prep', code: 'carrier_home_prep', title: 'Подготовьте безопасное место', items: ['Переноска открыта', 'Плед внутри'], done: true },
        { type: 'drill', code: 'carrier_voluntary_entry', title: 'Добровольный вход', objective: 'Кот сам заходит хотя бы передними лапами.', micro_steps: [{ text: 'Положите лакомство у входа.' }, { text: 'Дождитесь добровольного входа.' }], timer_seconds: 360, mastery_target: 3, mastery: { calmDays: 1, target: 3 }, stop_signals: ['уходит', 'прижимает уши'], difficulty: 'easy', base_xp: 16, done: false },
      ] },
  ],
};

const wrap = <T,>(data: T) => Promise.resolve({ data: { data } });

const demoAchievements = [
  { code: 'first_drill', title: 'Первая лапка', emoji: 'paw', description: 'Завершите первое действие с питомцем.', category: 'general', earned: true, earnedAt: '2026-06-10T10:00:00Z' },
  { code: 'wise_pause', title: 'Знаю, когда остановиться', emoji: 'stop', description: 'Ответственно остановите практику.', category: 'general', earned: true, earnedAt: '2026-06-11T10:00:00Z' },
  { code: 'carrier_friend', title: 'Друг переноски', emoji: 'basket', description: 'Освойте добровольный вход за 3 спокойных дня.', category: 'travel', earned: true, earnedAt: '2026-06-12T10:00:00Z' },
  { code: 'carrier_graduate', title: 'Переноска без аврала', emoji: 'car', description: 'Выпуститесь из курса про переноску.', category: 'travel', earned: false, earnedAt: null },
  { code: 'calm_family', title: 'Дом говорит одним голосом', emoji: 'home', description: 'Выпуститесь из курса про границы.', category: 'behavior', earned: false, earnedAt: null },
  { code: 'seven_day_ritual', title: 'Семь спокойных вечеров', emoji: 'candle', description: 'Поддержите серию 7 дней.', category: 'routine', earned: false, earnedAt: null },
  { code: 'calm_star', title: 'Спокойная звезда', emoji: 'star', description: 'Наберите 150 XP.', category: 'general', earned: false, earnedAt: null },
];

const demoAttempt = {
  id: 101,
  petId: 1,
  programCode: 'carrier_friends',
  stageCode: 'carrier_home',
  blockCode: 'carrier_voluntary_entry',
  status: 'running',
  difficulty: 'easy',
  result: null,
  awardedXp: null,
  startedAt: '2026-06-13T08:00:00Z',
  finishedAt: null,
  journalNote: null,
};

const demoHistory = [
  {
    ...demoAttempt,
    status: 'completed',
    result: 'completed',
    awardedXp: 15,
    finishedAt: '2026-06-12T08:05:00Z',
    sessionTitle: 'Спокойная шлейка',
    journalNote: 'Мурзик спокойно подошёл к шлейке два раза.',
  },
];

const devHttp: PluginHttp = {
  get: <T = unknown>(url: string) => {
    if (url.endsWith('/bootstrap')) return wrap({ ...demoBootstrap, needsAssessment: !assessmentDone }) as Promise<{ data: T }>;
    if (url.endsWith('/progression')) return wrap(demoProgression) as Promise<{ data: T }>;
    if (url.endsWith('/achievements')) return wrap(demoAchievements) as Promise<{ data: T }>;
    if (url.includes('/pets/') && url.endsWith('/profile')) {
      return wrap({ pet: demoPets[0], progression: demoProgression, achievements: demoAchievements, recentAttempts: demoHistory }) as Promise<{ data: T }>;
    }
    if (url.endsWith('/attempt-history')) return wrap(demoHistory) as Promise<{ data: T }>;
    if (url.endsWith('/assessment/questions')) return wrap(demoQuestions) as Promise<{ data: T }>;
    if (url.endsWith('/assessment')) return wrap(assessmentDone ? demoAssessmentResult : null) as Promise<{ data: T }>;
    if (url.endsWith('/metrics')) return wrap(demoMetrics) as Promise<{ data: T }>;
    if (url.endsWith('/report')) return wrap(demoReport) as Promise<{ data: T }>;
    if (url.endsWith('/pets')) return wrap(demoPets) as Promise<{ data: T }>;
    if (url.endsWith('/programs')) return wrap(demoPrograms) as Promise<{ data: T }>;
    if (url.includes('/programs/')) return wrap(demoProgramDetail) as Promise<{ data: T }>;
    if (url.includes('/drill-attempts/')) return wrap(demoAttempt) as Promise<{ data: T }>;
    return wrap([]) as Promise<{ data: T }>;
  },
  post: <T = unknown, D = unknown>(url: string, body?: D) => {
    if (url.endsWith('/auth/register')) return Promise.resolve({ data: { user: demoBootstrap.user } as T });
    if (url.endsWith('/password/forgot')) return Promise.resolve({ data: { message: 'sent' } as T });
    if (url.endsWith('/password/reset')) return Promise.resolve({ data: { message: 'reset' } as T });
    if (url.endsWith('/assessment')) {
      assessmentDone = true;
      return wrap(demoAssessmentResult) as Promise<{ data: T }>;
    }
    if (url.endsWith('/metrics')) return wrap(demoMetrics) as Promise<{ data: T }>;
    const activateMatch = url.match(/\/pets\/(\d+)\/activate$/);
    if (activateMatch) {
      const id = Number(activateMatch[1]);
      demoPets.forEach((p) => {
        p.isActive = p.id === id;
      });
      return wrap(demoPets.find((p) => p.id === id) ?? demoPets[0]) as Promise<{ data: T }>;
    }
    if (url.endsWith('/enroll')) {
      return wrap({ programCode: 'carrier_friends', programTitle: 'Дружим с переноской', programIcon: 'basket', programType: 'course', status: 'active', currentStageCode: 'carrier_home', startedAt: '2026-06-15T08:00:00Z', graduatedAt: null }) as Promise<{ data: T }>;
    }
    if (url.endsWith('/finish')) {
      const journalNote = (body as { journalNote?: string } | undefined)?.journalNote?.trim() || null;
      return wrap({
        result: 'completed',
        xp: 16,
        outcome: 'calm',
        coaching: null,
        masteredDrill: false,
        graduated: [],
        unlocked: [{ code: 'first_drill', title: 'Первая лапка', emoji: 'paw' }],
        attempt: { ...demoAttempt, status: 'completed', outcome: 'calm', finishedAt: '2026-06-13T08:05:00Z', journalNote },
      }) as Promise<{ data: T }>;
    }
    if (url.endsWith('/drill-attempts')) return wrap(demoAttempt) as Promise<{ data: T }>;
    return wrap({}) as Promise<{ data: T }>;
  },
  put: <T = unknown>(url: string) => {
    if (url.endsWith('/note')) return wrap({ ...demoHistory[0], journalNote: 'Обновленная заметка' }) as Promise<{ data: T }>;
    return wrap({}) as Promise<{ data: T }>;
  },
  patch: <T = unknown>() => wrap({}) as Promise<{ data: T }>,
  delete: <T = unknown>() => wrap({ archived: true }) as Promise<{ data: T }>,
  login: async () => demoBootstrap.user,
  logout: async () => undefined,
  refresh: async () => undefined,
  currentUser: async () => demoBootstrap.user,
};

async function bootstrap(): Promise<void> {
  // Standalone dev tries to use backend-owned validation rules; offline preview keeps SDK defaults.
  await loadValidationConstraintsFromApi().catch(() => undefined);

  const root = document.getElementById('root');
  if (!root) {
    throw new Error('Root element #root not found.');
  }

  const host = createStubHost({
    basePath: PLUGIN_MOUNT_PATH,
    user: demoBootstrap.user,
    http: devHttp,
  });

  mount(root, host);
}

void bootstrap();
