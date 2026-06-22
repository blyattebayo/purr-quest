import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { segmentPath } from '../app/navConfig';
import { PLUGIN_MOUNT_PATH } from '../app/paths';
import { useStore } from '../app/stores/StoreContext';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { Spinner } from '../ui/Spinner';

export const AuthGate = observer(function AuthGate({ children }: { children: ReactNode }) {
  const { authStore } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    void authStore.initialize();
  }, [authStore]);

  useEffect(() => {
    if (authStore.isAuthenticated && location.pathname.endsWith('/login')) {
      navigate(segmentPath(''), { replace: true });
    }
  }, [authStore.isAuthenticated, location.pathname, navigate]);

  if (!authStore.initialized || authStore.loading && !authStore.isAuthenticated) {
    return (
      <div className="pq-root grid min-h-dvh place-items-center bg-cream px-5">
        <Spinner label="Проверяем вход…" />
      </div>
    );
  }

  if (!authStore.isAuthenticated) {
    // Гостевая зона: вход и регистрация. Любой другой путь ведёт на вход.
    return (
      <Routes>
        <Route path="register" element={<RegisterPage />} />
        <Route path={`${PLUGIN_MOUNT_PATH}/register`} element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path={`${PLUGIN_MOUNT_PATH}/forgot-password`} element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path={`${PLUGIN_MOUNT_PATH}/reset-password`} element={<ResetPasswordPage />} />
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  return <>{children}</>;
});
