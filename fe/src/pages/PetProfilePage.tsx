import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { AttemptHistoryDto, PetProfileDto } from '../api/types';
import { segmentPath } from '../app/navConfig';
import { goalLabel } from '../features/pets/goals';
import { useStore } from '../app/stores/StoreContext';
import { PageHeader } from '../ui/PageHeader';
import { PaperCard } from '../ui/PaperCard';
import { ProgressBar } from '../ui/ProgressBar';
import { PqButton } from '../ui/Button';
import { Spinner } from '../ui/Spinner';

export const PetProfilePage = observer(function PetProfilePage() {
  const { api, notifications, journalStore } = useStore();
  const { petId } = useParams<{ petId: string }>();
  const navigate = useNavigate();
  const id = Number(petId);
  const [profile, setProfile] = useState<PetProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!Number.isFinite(id) || id <= 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    api.petProfile(id)
      .then((data) => {
        setProfile(data);
        setNoteDrafts(Object.fromEntries(data.recentAttempts.map((attempt) => [attempt.id, attempt.journalNote ?? ''])));
      })
      .catch(() => notifications.error('Профиль питомца не найден'))
      .finally(() => setLoading(false));
  }, [api, id, notifications]);

  const saveNote = async (attempt: AttemptHistoryDto) => {
    const note = noteDrafts[attempt.id] ?? '';
    const ok = await journalStore.saveNote(attempt.id, note);
    if (ok) {
      setProfile((current) =>
        current
          ? {
              ...current,
              recentAttempts: current.recentAttempts.map((item) =>
                item.id === attempt.id ? { ...item, journalNote: note.trim() || null } : item,
              ),
            }
          : current,
      );
    }
  };

  if (loading) {
    return <Spinner label="Загрузка профиля…" />;
  }

  if (!profile) {
    return (
      <PaperCard className="mt-8 p-5 text-center">
        <p className="font-bold">Питомец не найден.</p>
        <PqButton block className="mt-4" onClick={() => navigate(segmentPath('profile'))}>
          К профилю
        </PqButton>
      </PaperCard>
    );
  }

  const { pet, progression, achievements, recentAttempts } = profile;
  const span = progression.nextLevelXp - progression.currentLevelXp;
  const levelPct = span > 0 ? Math.round(((progression.totalXp - progression.currentLevelXp) / span) * 100) : 100;
  const earned = achievements.filter((achievement) => achievement.earned).length;

  return (
    <div>
      <PageHeader eyebrow="Питомец" title={`${pet.avatar ?? '🐱'} ${pet.name}`} />

      <PaperCard tape className="mt-5 p-5">
        <div className="flex items-center gap-4">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-yellow-warm/60 text-4xl shadow">{pet.avatar ?? '🐱'}</div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold">{pet.name}</h2>
            <p className="mt-1 text-sm text-brown-ink/60">{pet.age ?? 'Возраст не указан'}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {pet.goals.map((goal) => (
                <span key={goal} className="rounded-full bg-sage/20 px-2 py-0.5 text-[10px] font-bold text-sage">
                  {goalLabel(goal)}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/60">
            <span>Уровень {progression.level}</span>
            <span>{progression.totalXp} XP</span>
          </div>
          <ProgressBar percent={levelPct} className="mt-1.5" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-yellow-warm/45 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/60">Серия</p>
            <p className="mt-0.5 text-lg font-bold">🔥 {progression.streakDays}</p>
          </div>
          <div className="rounded-2xl bg-dusty-blue/15 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-brown-ink/60">Стикеры</p>
            <p className="mt-0.5 text-lg font-bold">⭐ {earned} / {achievements.length}</p>
          </div>
        </div>
      </PaperCard>

      <h3 className="mt-6 text-base font-bold">Последние квесты</h3>
      <div className="mt-3 space-y-3">
        {recentAttempts.length === 0 ? (
          <PaperCard className="p-5 text-center text-sm text-brown-ink/60">История пока пустая.</PaperCard>
        ) : (
          recentAttempts.map((attempt) => (
            <PaperCard key={attempt.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{attempt.sessionTitle}</p>
                  <p className="mt-0.5 text-xs text-brown-ink/60">
                    {attempt.result === 'safe_stop' ? 'Спокойная остановка' : 'Завершено'} · +{attempt.awardedXp ?? 0} XP
                  </p>
                </div>
                <span className="rounded-full bg-ivory px-2 py-1 text-[10px] font-bold text-brown-ink/60">
                  {attempt.finishedAt ? new Date(attempt.finishedAt).toLocaleDateString('ru-RU') : ''}
                </span>
              </div>
              <textarea
                value={noteDrafts[attempt.id] ?? ''}
                onChange={(e) => setNoteDrafts((drafts) => ({ ...drafts, [attempt.id]: e.target.value }))}
                placeholder="Заметка о квесте"
                className="mt-3 min-h-20 w-full rounded-2xl border border-border bg-ivory px-3 py-2 text-sm outline-none ring-orange-reward focus:ring-2"
              />
              <button
                onClick={() => void saveNote(attempt)}
                disabled={journalStore.saving}
                className="mt-2 text-xs font-bold text-orange-reward disabled:opacity-50"
              >
                Сохранить заметку
              </button>
            </PaperCard>
          ))
        )}
      </div>
    </div>
  );
});
