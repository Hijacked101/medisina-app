import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth, type Role } from './auth/AuthProvider';
import { CustomerPWA } from './features/customer/CustomerPWA';
import { DriverPWA } from './features/driver/DriverPWA';
import { DemoLogin, type DemoRole } from './features/shared/DemoLogin';
import { OfflineIndicator } from './features/shared/OfflineIndicator';
import { PharmacistPWA } from './features/pharmacist/PharmacistPWA';
import { PWAInstallButton } from './features/shared/PWAInstallButton';
import { MedisinaProvider, useMedisina } from './store/medisinaStore';

const ROLE_LABELS: Record<Role, string> = {
  customer: 'Customer',
  pharmacist: 'Pharmacist',
  driver: 'Driver',
  admin: 'Admin',
};

const CenteredMessage: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <main className="grid min-h-screen place-items-center bg-surface px-gutter-lg text-center">
    <div className="flex max-w-sm flex-col items-center gap-gutter-md">
      <p className="font-display text-headline-md text-on-surface">{title}</p>
      {children}
    </div>
  </main>
);

const outlineButton =
  'min-h-[44px] rounded-md border border-outline-variant px-gutter-lg font-label text-label-lg text-on-surface hover:bg-surface-container-low';

const DemoWorkspace: React.FC = () => {
  const { resetDemoState } = useMedisina();
  const [demoRole, setDemoRole] = useState<DemoRole | null>(null);

  useEffect(() => {
    document.title = demoRole ? `${ROLE_LABELS[demoRole]} | Medisina` : 'Medisina';
  }, [demoRole]);

  if (!demoRole) {
    return <DemoLogin onEnter={setDemoRole} />;
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-gutter-md border-b border-outline-variant bg-surface-container-lowest/95 px-gutter-md backdrop-blur sm:px-gutter-lg">
        <a href="#top" className="font-display text-headline-md text-primary">Medisina</a>
        <div className="flex items-center gap-gutter-sm">
          <span className="hidden rounded-full bg-primary-container px-gutter-md py-gutter-xs font-label text-label-sm text-on-primary-container sm:inline-flex">
          {`Demo · ${ROLE_LABELS[demoRole]}`}
          </span>
          <PWAInstallButton />
          <button
            type="button"
            onClick={resetDemoState}
            className="min-h-[40px] rounded-md border border-outline-variant px-gutter-md font-label text-label-sm text-on-surface hover:bg-surface-container-low"
          >
            Reset demo
          </button>
          <button
            type="button"
            onClick={() => setDemoRole(null)}
            className="min-h-[40px] rounded-md px-gutter-sm font-label text-label-sm text-primary hover:bg-primary-container"
          >
            Change role
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-xl px-gutter-sm pb-28 pt-gutter-md sm:px-gutter-lg sm:pt-gutter-lg">
        {demoRole === 'customer' && <CustomerPWA onLogout={() => setDemoRole(null)} />}
        {demoRole === 'pharmacist' && <PharmacistPWA onLogout={() => setDemoRole(null)} />}
        {demoRole === 'driver' && <DriverPWA onLogout={() => setDemoRole(null)} />}
      </main>

      <OfflineIndicator />
    </div>
  );
};

const LiveWorkspace: React.FC = () => {
  const auth = useAuth();
  const profile = auth.state.status === 'signedIn' ? auth.state.profile : null;
  const activeRole = profile?.role ?? null;

  useEffect(() => {
    document.title = activeRole ? `${ROLE_LABELS[activeRole]} | Medisina` : 'Medisina';
  }, [activeRole]);

  if (auth.state.status === 'loading') return <CenteredMessage title="Signing you in…" />;
  if (auth.state.status === 'error') {
    return (
      <CenteredMessage title="Something went wrong">
        <p className="font-body text-body-md text-on-surface-variant">{auth.state.message}</p>
        <div className="flex gap-gutter-sm">
          <button type="button" onClick={auth.retry} className={outlineButton}>Try again</button>
          <button type="button" onClick={() => void auth.signOut()} className={outlineButton}>Sign out</button>
        </div>
      </CenteredMessage>
    );
  }
  if (auth.state.status === 'signedOut') {
    return <DemoLogin mode="live" onSignIn={auth.signIn} onSignUp={auth.signUp} />;
  }

  if (!profile) return null;
  if (profile.role === 'admin') {
    return (
      <CenteredMessage title="No admin workspace yet">
        <p className="font-body text-body-md text-on-surface-variant">
          Signed in as {profile.email}. Admin accounts can use the API, but the app has no admin screens.
        </p>
        <button type="button" onClick={() => void auth.signOut()} className={outlineButton}>Sign out</button>
      </CenteredMessage>
    );
  }

  return (
    <CenteredMessage title={`${ROLE_LABELS[profile.role]} workspace not connected`}>
      <p className="font-body text-body-md text-on-surface-variant">
        Signed in as {profile.name}. This role's app screens are not connected to live data yet, so demo records are hidden here.
      </p>
      <button type="button" onClick={() => void auth.signOut()} className={outlineButton}>Sign out</button>
    </CenteredMessage>
  );
};

const MedisinaApplication: React.FC = () => {
  const auth = useAuth();
  if (auth.live) return <LiveWorkspace />;

  return (
    <MedisinaProvider>
      <DemoWorkspace />
    </MedisinaProvider>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MedisinaApplication />
    </AuthProvider>
  );
}
