import { Navigate, Route, Routes } from 'react-router-dom';
import { AttemptPage } from '../pages/AttemptPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { AssessmentPage } from '../pages/AssessmentPage';
import { HomeDashboard } from '../pages/HomeDashboard';
import { LoginPage } from '../pages/LoginPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { PetProfilePage } from '../pages/PetProfilePage';
import { ProfilePage } from '../pages/ProfilePage';
import { ProgramsPage } from '../pages/ProgramsPage';
import { ProgramDetailPage } from '../pages/ProgramDetailPage';
import { ProgressPage } from '../pages/ProgressPage';
import { ReportPage } from '../pages/ReportPage';
import { RegisterPage } from '../pages/RegisterPage';
import { RewardsPage } from '../pages/RewardsPage';
import { segmentPath } from './navConfig';
import { PLUGIN_MOUNT_PATH } from './paths';

/** Сегмент → элемент. Регистрируется и относительно, и от mountPath. */
const ROUTES: { path: string; element: React.ReactElement }[] = [
  { path: '', element: <HomeDashboard /> },
  { path: 'login', element: <LoginPage /> },
  { path: 'register', element: <RegisterPage /> },
  { path: 'forgot-password', element: <ForgotPasswordPage /> },
  { path: 'reset-password', element: <ResetPasswordPage /> },
  { path: 'onboarding', element: <Navigate to={segmentPath('assessment')} replace /> },
  { path: 'assessment', element: <AssessmentPage /> },
  { path: 'pets/:petId', element: <PetProfilePage /> },
  { path: 'programs', element: <ProgramsPage /> },
  { path: 'programs/:programCode', element: <ProgramDetailPage /> },
  { path: 'attempts/:attemptId', element: <AttemptPage /> },
  { path: 'progress', element: <ProgressPage /> },
  { path: 'report', element: <ReportPage /> },
  { path: 'rewards', element: <RewardsPage /> },
  { path: 'profile', element: <ProfilePage /> },
];

/**
 * Роуты micro-app работают и в автономном режиме (пути от '/'), и при
 * монтировании хостом по mountPath — каждый сегмент регистрируется дважды
 * (см. эталон context-router).
 */
export function AppRoutes() {
  return (
    <Routes>
      {ROUTES.map(({ path, element }) => (
        <Route key={`rel:${path || 'index'}`} path={path || undefined} index={path === ''} element={element} />
      ))}
      {ROUTES.map(({ path, element }) => (
        <Route
          key={`abs:${path || 'index'}`}
          path={path ? `${PLUGIN_MOUNT_PATH}/${path}` : PLUGIN_MOUNT_PATH}
          element={element}
        />
      ))}
    </Routes>
  );
}
