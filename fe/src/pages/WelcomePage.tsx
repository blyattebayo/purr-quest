import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import type { PetInput } from '../api/types';
import { useStore } from '../app/stores/StoreContext';
import { PetFormModal } from '../features/pets/components/PetFormModal';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';

/** Первый запуск без питомца: знакомство + создание профиля питомца. */
export const WelcomePage = observer(function WelcomePage() {
  const { petStore, bootstrapStore } = useStore();
  const [open, setOpen] = useState(false);

  const create = async (input: PetInput) => {
    const ok = await petStore.create(input);
    if (ok) {
      setOpen(false);
      // Профиль создан → OnboardingGate сам откроет обязательный ассессмент
      // (после обновления bootstrap), без перехода на Home.
      await bootstrapStore.load();
    }
  };

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="text-6xl">🐱</div>
      <h1 className="mt-4 text-2xl font-bold">Добро пожаловать в PurrQuest</h1>
      <p className="mt-2 max-w-xs text-sm text-brown-ink/70">
        Спокойные ежедневные квесты для вас и кошки. Начнём с маленького профиля питомца.
      </p>

      <PaperCard wobble={1} className="mt-6 w-full p-5">
        <p className="text-sm font-bold">Что дальше</p>
        <ul className="mt-2 space-y-1 text-left text-sm text-brown-ink/70">
          <li>🐾 Создаём профиль питомца</li>
          <li>🧭 Короткий ассессмент — узнаём кота</li>
          <li>🎓 Получаем персональный план программ</li>
        </ul>
      </PaperCard>

      <PqButton block className="mt-6 py-4 text-lg" onClick={() => setOpen(true)}>
        🐾 Создать профиль питомца
      </PqButton>

      {open ? <PetFormModal saving={petStore.saving} onSubmit={create} onClose={() => setOpen(false)} /> : null}
    </div>
  );
});
