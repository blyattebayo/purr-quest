import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { useStore } from '../app/stores/StoreContext';

/**
 * Мягкое напоминание подтвердить email. Показывается только при явном
 * emailVerified === false; доступ к игре не блокирует (soft-gate).
 */
export const VerificationBanner = observer(function VerificationBanner() {
  const { authStore } = useStore();
  const [sending, setSending] = useState(false);

  if (!authStore.needsEmailVerification) {
    return null;
  }

  const resend = async () => {
    setSending(true);
    try {
      await authStore.resendVerification();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mb-3 flex items-center gap-3 rounded-2xl border border-orange-reward/40 bg-orange-reward/10 px-4 py-3">
      <span className="text-lg">✉️</span>
      <p className="flex-1 text-sm font-bold text-brown-ink/80">
        Подтвердите email — мы отправили ссылку на вашу почту.
      </p>
      <button
        type="button"
        disabled={sending}
        onClick={resend}
        className="shrink-0 rounded-xl bg-orange-reward px-3 py-1.5 text-xs font-extrabold text-primary-foreground disabled:opacity-60"
      >
        {sending ? 'Отправка…' : 'Отправить ещё'}
      </button>
    </div>
  );
});
