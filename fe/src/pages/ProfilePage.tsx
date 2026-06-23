import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PetDto, PetInput } from '../api/types';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import { goalLabel } from '../features/pets/goals';
import { PetFormModal } from '../features/pets/components/PetFormModal';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';
import { Modal } from '../ui/Modal';

type FormState = { mode: 'create' } | { mode: 'edit'; pet: PetDto } | null;

/** Профиль: питомцы (мультикот), активный, добавление/правка, заметка о безопасности. */
export const ProfilePage = observer(function ProfilePage() {
  const { authStore, petStore } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(null);
  const [archiveTarget, setArchiveTarget] = useState<PetDto | null>(null);

  useEffect(() => {
    void petStore.load();
  }, [petStore]);

  const submit = async (input: PetInput) => {
    const ok = form?.mode === 'edit' ? await petStore.update(form.pet.id, input) : await petStore.create(input);
    if (ok) {
      setForm(null);
    }
  };

  const archive = (pet: PetDto) => {
    setArchiveTarget(pet);
  };

  const logout = async () => {
    const ok = await authStore.logout();
    if (ok) {
      navigate(segmentPath('login'), { replace: true });
    }
  };

  const account = authStore.user;

  return (
    <div>
      <h1 className="text-2xl font-bold">Профиль</h1>

      {account ? (
        <PaperCard className="mt-5 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Аккаунт</p>
          <p className="mt-1 text-sm font-bold">{account.name ?? 'Пользователь'}</p>
          <p className="text-xs text-brown-ink/60">{account.email}</p>
          {authStore.canLogout ? (
            <PqButton block variant="secondary" className="mt-3" loading={authStore.loading} onClick={() => void logout()}>
              Выйти
            </PqButton>
          ) : (
            <p className="mt-2 rounded-2xl bg-parchment/70 p-3 text-xs text-brown-ink/60">
              Входом управляет оболочка Polymorph.
            </p>
          )}
        </PaperCard>
      ) : null}

      {!petStore.hasPets && petStore.loaded ? (
        <PaperCard wobble={1} className="mt-5 p-6 text-center">
          <div className="text-5xl">🐱</div>
          <p className="mt-3 font-bold">Расскажите о питомце</p>
          <p className="mt-1 text-sm text-brown-ink/60">Маленькое интро поможет подобрать самые мягкие сессии.</p>
          <PqButton block className="mt-4" onClick={() => setForm({ mode: 'create' })}>
            Создать профиль
          </PqButton>
        </PaperCard>
      ) : null}

      <div className="mt-5 space-y-3">
        {petStore.pets.map((pet) => (
          <PaperCard
            key={pet.id}
            tape={pet.isActive}
            className={`p-4 ${pet.isActive ? 'ring-2 ring-sage' : 'opacity-70'}`}
          >
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-yellow-warm/60 text-2xl shadow">
                  {pet.avatar || '🐱'}
                </div>
                {pet.isActive ? (
                  <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-sage text-[11px] text-primary-foreground shadow">✓</span>
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-base font-bold">{pet.name}</p>
                  {pet.isActive ? (
                    <span className="shrink-0 rounded-full bg-sage px-2 py-0.5 text-[10px] font-extrabold text-primary-foreground">активный</span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                  {pet.age ? <span className="text-xs text-brown-ink/60">{pet.age}</span> : null}
                  {pet.goals.slice(0, 3).map((g) => (
                    <span key={g} className="rounded-full bg-sage/20 px-2 py-0.5 text-[10px] font-bold text-sage">
                      {goalLabel(g)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-4 border-t border-border/50 pt-2.5 text-xs font-bold">
              <button onClick={() => setForm({ mode: 'edit', pet })} className="text-orange-reward">Править</button>
              <button onClick={() => navigate(segmentPath(`pets/${pet.id}`))} className="text-brown-ink/55">Открыть</button>
              <button onClick={() => archive(pet)} className="ml-auto text-brown-ink/40">Убрать</button>
            </div>

            {!pet.isActive ? (
              <PqButton block variant="secondary" className="mt-3" loading={petStore.saving} onClick={() => void petStore.activate(pet.id)}>
                Сделать активным
              </PqButton>
            ) : null}
          </PaperCard>
        ))}
      </div>

      {petStore.hasPets ? (
        <button
          onClick={() => setForm({ mode: 'create' })}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-beige bg-transparent px-4 py-3 text-sm font-bold text-brown-ink/70"
        >
          + Добавить питомца
        </button>
      ) : null}

      {petStore.activePet ? (
        <button
          onClick={() => navigate(segmentPath('assessment'))}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-ivory px-4 py-3 text-left"
        >
          <span className="text-xl">🧭</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Ассессмент питомца</p>
            <p className="text-[11px] text-brown-ink/55">Обновить портрет и пересобрать персональный план.</p>
          </div>
          <span className="shrink-0 text-xs font-extrabold text-orange-reward">Пройти →</span>
        </button>
      ) : null}

      {petStore.activePet ? (
        <button
          onClick={() => navigate(segmentPath('report'))}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-ivory px-4 py-3 text-left"
        >
          <span className="text-xl">📋</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Отчёт для специалиста</p>
            <p className="text-[11px] text-brown-ink/55">Динамика и наблюдения для ветеринара или зоопсихолога.</p>
          </div>
          <span className="shrink-0 text-xs font-extrabold text-orange-reward">Открыть →</span>
        </button>
      ) : null}

      <h3 className="mt-6 text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Заметка о безопасности</h3>
      <PaperCard className="mt-2 flex items-start gap-3 bg-coral/15 p-4">
        <span className="text-xl">🌷</span>
        <p className="text-xs font-medium text-brown-ink/80">
          Всегда останавливайте сессию при признаках стресса — прижатые уши, резкие движения хвостом, желание спрятаться. Пауза — это
          прогресс.
        </p>
      </PaperCard>

      {form ? (
        <PetFormModal
          initial={form.mode === 'edit' ? form.pet : undefined}
          saving={petStore.saving}
          onSubmit={submit}
          onClose={() => setForm(null)}
        />
      ) : null}

      {archiveTarget ? (
        <Modal
          title="Убрать питомца?"
          onClose={() => setArchiveTarget(null)}
          footer={
            <div className="grid grid-cols-2 gap-3">
              <PqButton variant="secondary" onClick={() => setArchiveTarget(null)}>
                Отмена
              </PqButton>
              <PqButton
                loading={petStore.saving}
                onClick={() => {
                  void petStore.remove(archiveTarget.id);
                  setArchiveTarget(null);
                }}
              >
                Убрать
              </PqButton>
            </div>
          }
        >
          <p className="text-sm text-brown-ink/70">
            История и прогресс {archiveTarget.name} сохранятся. Профиль можно будет восстановить через данные приложения.
          </p>
        </Modal>
      ) : null}
    </div>
  );
});
