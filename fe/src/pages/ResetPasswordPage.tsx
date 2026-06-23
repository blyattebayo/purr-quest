import { observer } from 'mobx-react-lite';
import { passwordConstraint } from '@polymorph/plugin-sdk';
import { FormEvent, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { useStore } from '../app/stores/StoreContext';
import { PaperCard } from '../ui/PaperCard';
import { PqButton } from '../ui/Button';

export const ResetPasswordPage = observer(function ResetPasswordPage() {
  const { authStore } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const email = params.get('email') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const mismatch = confirm !== '' && password !== confirm;
  const linkValid = token !== '' && email !== '';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mismatch) {
      return;
    }
    const ok = await authStore.resetPassword({
      email,
      token,
      password,
      password_confirmation: confirm,
    });
    if (ok) {
      navigate(segmentPath('login'), { replace: true });
    }
  };

  return (
    <div className="pq-root grid min-h-dvh place-items-center bg-cream px-5">
      <PaperCard tape wobble={1} className="w-full max-w-md p-6">
        <div className="text-center">
          <div className="text-5xl">🔒</div>
          <h1 className="mt-3 text-2xl font-bold">Новый пароль</h1>
          <p className="mt-1 text-sm text-brown-ink/65">Придумайте новый пароль для {email || 'аккаунта'}.</p>
        </div>

        {!linkValid ? (
          <p className="mt-6 rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-center text-sm font-bold text-brown-ink/80">
            Ссылка сброса неполная или устарела. Запросите новую.
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Новый пароль</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={passwordConstraint.min}
                maxLength={passwordConstraint.max}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border bg-ivory px-4 py-3 font-bold outline-none ring-orange-reward focus:ring-2"
              />
            </label>

            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Повторите пароль</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={passwordConstraint.min}
                maxLength={passwordConstraint.max}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border bg-ivory px-4 py-3 font-bold outline-none ring-orange-reward focus:ring-2"
              />
            </label>

            {mismatch ? <p className="text-sm font-bold text-coral">Пароли не совпадают</p> : null}
            {authStore.error ? <p className="text-sm font-bold text-coral">{authStore.error}</p> : null}

            <PqButton block loading={authStore.loading} disabled={password.length < passwordConstraint.min || mismatch}>
              Сохранить пароль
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
