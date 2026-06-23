import type { PluginHost } from '@polymorph/plugin-sdk';
import { useEffect, useMemo } from 'react';
import { AppRoutes } from './app/routes';
import { RootStore } from './app/stores/RootStore';
import { StoreProvider } from './app/stores/StoreContext';
import { AuthGate } from './components/AuthGate';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingGate } from './components/OnboardingGate';
import { VerificationFlash } from './components/VerificationFlash';
import './styles.css';

export default function PurrQuestApp({ host }: { host: PluginHost }) {
  const store = useMemo(() => new RootStore(host), [host]);

  useEffect(() => () => store.dispose(), [store]);

  return (
    <StoreProvider store={store}>
      <ErrorBoundary>
        <VerificationFlash />
        <AuthGate>
          <AppShell>
          <OnboardingGate>
            <AppRoutes />
          </OnboardingGate>
          </AppShell>
        </AuthGate>
      </ErrorBoundary>
    </StoreProvider>
  );
}
