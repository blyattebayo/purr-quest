import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import { useStore } from '../app/stores/StoreContext';
import { AssessmentPage } from '../pages/AssessmentPage';
import { WelcomePage } from '../pages/WelcomePage';
import { PqButton } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { Spinner } from '../ui/Spinner';

/**
 * Гейт первого запуска:
 *  — питомцы грузятся → спиннер;
 *  — нет питомцев → знакомство + создание профиля;
 *  — питомец есть, но не пройден ассессмент → сразу ассессмент (обязателен, без Home-мигания);
 *  — иначе само приложение.
 */
export const OnboardingGate = observer(function OnboardingGate({ children }: { children: ReactNode }) {
  const store = useStore();
  const { petStore, bootstrapStore } = store;

  // Загрузка стартовых данных провалилась → ошибка с «Повторить», а не вечный спиннер (F1).
  if (bootstrapStore.failed || petStore.failed) {
    return (
      <EmptyState
        emoji="🙀"
        title="Не удалось загрузить"
        text="Проверьте соединение и попробуйте снова."
        action={
          <PqButton onClick={() => void store.invalidate('bootstrap', 'pets')}>Повторить</PqButton>
        }
      />
    );
  }

  if (!petStore.loaded || !bootstrapStore.ready) {
    return <Spinner label="Загрузка…" />;
  }

  if (!petStore.hasPets) {
    return <WelcomePage />;
  }

  if (bootstrapStore.needsAssessment) {
    return <AssessmentPage />;
  }

  return <>{children}</>;
});
