import { observer } from 'mobx-react-lite';
import { emailConstraint, passwordConstraint } from '@polymorph/plugin-sdk';
import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';

const SELF_REGISTRATION_ENABLED = import.meta.env.VITE_AUTH_SELF_REGISTRATION_ENABLED === 'true';

export const LoginPage = observer(function LoginPage() {
  const { authStore } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ok = await authStore.login({ email: email.trim(), password });
    if (ok) {
      navigate(segmentPath(''), { replace: true });
    }
  };

  return (
    <div className="pq-root grid min-h-dvh place-items-center bg-cream px-5">
      <PaperCard tape wobble={1} className="w-full max-w-md p-6">
        <div className="text-center">
          <div className="text-5xl">🐱</div>
          <h1 className="mt-3 text-2xl font-bold">Вход в PurrQuest</h1>
          <p className="mt-1 text-sm text-brown-ink/65">Введите учётные данные ядра Polymorph, чтобы продолжить квесты.</p>
        </div>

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

          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Пароль</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              minLength={passwordConstraint.min}
              maxLength={passwordConstraint.max}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-border bg-ivory px-4 py-3 font-bold outline-none ring-orange-reward focus:ring-2"
            />
          </label>

          {authStore.error ? <p className="text-sm font-bold text-coral">{authStore.error}</p> : null}

          <PqButton block loading={authStore.loading} disabled={email.trim() === '' || password.length < passwordConstraint.min}>
            Войти
          </PqButton>
        </form>

        {SELF_REGISTRATION_ENABLED ? (
          <p className="mt-4 text-center text-sm text-brown-ink/65">
            Нет аккаунта?{' '}
            <button
              type="button"
              className="font-bold text-orange-reward underline"
              onClick={() => navigate(segmentPath('register'), { replace: true })}
            >
              Зарегистрироваться
            </button>
          </p>
        ) : null}
        <p className="mt-1 text-center text-sm text-brown-ink/65">
          <button
            type="button"
            className="font-bold text-orange-reward underline"
            onClick={() => navigate(segmentPath('forgot-password'), { replace: true })}
          >
            Забыли пароль?
          </button>
        </p>
      </PaperCard>
    </div>
  );
});
