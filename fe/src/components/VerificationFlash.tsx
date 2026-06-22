import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../app/stores/StoreContext';

const MESSAGES: Record<string, { kind: 'success' | 'warning' | 'error'; text: string }> = {
  verified: { kind: 'success', text: 'Email подтверждён — спасибо!' },
  already: { kind: 'warning', text: 'Email уже был подтверждён.' },
  error: { kind: 'error', text: 'Ссылка подтверждения недействительна или устарела.' },
};

/**
 * Обрабатывает возврат из письма (?verify=verified|already|error): показывает
 * уведомление, обновляет пользователя (чтобы убрать баннер) и чистит URL.
 * Рендерится выше AuthGate, поэтому работает и для гостя, и для залогиненного.
 */
export function VerificationFlash() {
  const { authStore, notifications } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const flag = params.get('verify');
    if (!flag) {
      return;
    }

    const message = MESSAGES[flag] ?? MESSAGES.error;
    notifications[message.kind](message.text);

    if (flag === 'verified') {
      void authStore.refreshCurrentUser();
    }

    params.delete('verify');
    const search = params.toString();
    navigate({ pathname: location.pathname, search: search ? `?${search}` : '' }, { replace: true });
  }, [location.pathname, location.search, authStore, notifications, navigate]);

  return null;
}
