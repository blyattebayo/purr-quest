import { observer } from 'mobx-react-lite';
import { emailConstraint } from '@polymorph/plugin-sdk';
import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';

export const ForgotPasswordPage = observer(function ForgotPasswordPage() {
  const { authStore } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ok = await authStore.requestPasswordReset(email.trim());
    if (ok) {
      setSent(true);
    }
  };

  return (
    <div className="pq-root grid min-h-dvh place-items-center bg-cream px-5">
      <PaperCard tape wobble={1} className="w-full max-w-md p-6">
        <div className="text-center">
          <div className="text-5xl">🔑</div>
          <h1 className="mt-3 text-2xl font-bold">Сброс пароля</h1>
          <p className="mt-1 text-sm text-brown-ink/65">
            Введите email — пришлём ссылку для установки нового пароля.
          </p>
        </div>

        {sent ? (
          <p className="mt-6 rounded-2xl border border-leaf/40 bg-leaf/10 px-4 py-3 text-center text-sm font-bold text-brown-ink/80">
            Если такой email есть, проверьте почту и перейдите по ссылке.
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Email</span>
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={emailConstraint.max}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border bg-ivory px-4 py-3 font-bold outline-none ring-orange-reward focus:ring-2"
              />
            </label>

            {authStore.error ? <p className="text-sm font-bold text-coral">{authStore.error}</p> : null}

            <PqButton block loading={authStore.loading} disabled={email.trim() === ''}>
              Отправить ссылку
            </PqButton>
          </form>
        )}

        <p className="mt-4 text-center text-sm text-brown-ink/65">
          <button
            type="button"
            className="font-bold text-orange-reward underline"
            onClick={() => navigate(segmentPath('login'), { replace: true })}
          >
            Вернуться ко входу
          </button>
        </p>
      </PaperCard>
    </div>
  );
});
