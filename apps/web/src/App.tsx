import React, { useEffect, useState } from 'react'
import { CustomerPWA } from './features/customer/CustomerPWA';
import { DriverPWA } from './features/driver/DriverPWA';
import { DemoLogin, type DemoRole } from './features/shared/DemoLogin';
import { OfflineIndicator } from './features/shared/OfflineIndicator';
import { PharmacistPWA } from './features/pharmacist/PharmacistPWA';
import { PWAInstallButton } from './features/shared/PWAInstallButton';
import { MedisinaProvider, useMedisina } from './store/medisinaStore';

const ROLE_LABELS: Record<DemoRole, string> = {
  customer: 'Customer',
  pharmacist: 'Pharmacist',
  driver: 'Driver',
};

const MedisinaWorkspace: React.FC = () => {
  const { resetDemoState } = useMedisina();
  const [role, setRole] = useState<DemoRole | null>(null);

  useEffect(() => {
    document.title = role ? `${ROLE_LABELS[role]} | Medisina` : 'Medisina';
  }, [role]);

  if (!role) {
    return <DemoLogin onEnter={setRole} />;
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-gutter-md border-b border-outline-variant bg-surface-container-lowest/95 px-gutter-md backdrop-blur sm:px-gutter-lg">
        <a href="#top" className="font-display text-headline-md text-primary">Medisina</a>
        <div className="flex items-center gap-gutter-sm">
          <span className="hidden rounded-full bg-primary-container px-gutter-md py-gutter-xs font-label text-label-sm text-on-primary-container sm:inline-flex">
            Demo · {ROLE_LABELS[role]}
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
            onClick={() => setRole(null)}
            className="min-h-[40px] rounded-md px-gutter-sm font-label text-label-sm text-primary hover:bg-primary-container"
          >
            Sign out
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-xl px-gutter-sm pb-28 pt-gutter-md sm:px-gutter-lg sm:pt-gutter-lg">
        {role === 'customer' && <CustomerPWA onLogout={() => setRole(null)} />}
        {role === 'pharmacist' && <PharmacistPWA onLogout={() => setRole(null)} />}
        {role === 'driver' && <DriverPWA onLogout={() => setRole(null)} />}
      </main>

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <MedisinaProvider>
      <MedisinaWorkspace />
    </MedisinaProvider>
  );
}
