import React, { useState } from 'react';
import { CustomerPWA } from './features/customer/CustomerPWA';
import { DriverPWA } from './features/driver/DriverPWA';
import { OfflineIndicator } from './features/shared/OfflineIndicator';
import { PharmacistPWA } from './features/pharmacist/PharmacistPWA';
import { PWAInstallButton } from './features/shared/PWAInstallButton';
import { MedisinaProvider, useMedisina } from './store/medisinaStore';

type DesktopView = 'all' | 'customer' | 'pharmacist' | 'driver';
type MobileRole = 'customer' | 'pharmacist' | 'driver';

const MedisinaWorkspace: React.FC = () => {
  const { resetDemoState } = useMedisina();
  const [desktopView, setDesktopView] = useState<DesktopView>('all');
  const [mobileRole, setMobileRole] = useState<MobileRole>('customer');

  const handleSelectView = (view: DesktopView) => {
    setDesktopView(view);
    if (view !== 'all') {
      setMobileRole(view);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-gutter-lg xl:px-gutter-xl h-14 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleSelectView('all');
          }}
          className="font-display text-headline-md text-primary whitespace-nowrap shrink-0"
        >
          Medisina
        </a>

        <nav aria-label="Workspace views" className="hidden xl:flex items-center gap-6">
          {[
            { id: 'all' as const, label: 'All Screens' },
            { id: 'customer' as const, label: 'Patient' },
            { id: 'pharmacist' as const, label: 'Pharmacist' },
            { id: 'driver' as const, label: 'Rider' },
          ].map((item) => {
            const active = desktopView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                className={`py-gutter-xs text-label-lg whitespace-nowrap shrink-0 border-b-2 transition-colors duration-state-change ${
                  active
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={resetDemoState}
            className="min-h-[40px] px-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-sm hover:bg-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            Reset Demo
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-[1400px] mx-auto px-gutter-sm sm:px-gutter-lg py-gutter-md sm:py-gutter-lg pb-24 xl:pb-gutter-xl">
        {/* Desktop 3-way synchronized grid when "All Screens" is active on xl+ */}
        {desktopView === 'all' ? (
          <>
            <div className="hidden xl:grid xl:grid-cols-3 gap-gutter-xl items-start">
              <CustomerPWA />
              <PharmacistPWA />
              <DriverPWA />
            </div>

            {/* Mobile / Tablet single active role */}
            <div className="xl:hidden max-w-md mx-auto">
              {mobileRole === 'customer' && <CustomerPWA />}
              {mobileRole === 'pharmacist' && <PharmacistPWA />}
              {mobileRole === 'driver' && <DriverPWA />}
            </div>
          </>
        ) : (
          <div className="max-w-md mx-auto">
            {desktopView === 'customer' && <CustomerPWA />}
            {desktopView === 'pharmacist' && <PharmacistPWA />}
            {desktopView === 'driver' && <DriverPWA />}
          </div>
        )}
      </main>

      {/* Mobile / Tablet Fixed Bottom Role Switcher (<= 15% mobile height) */}
      <nav
        aria-label="Switch PWA role"
        className="xl:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant grid grid-cols-3"
      >
        {[
          { id: 'customer' as const, label: 'Patient', icon: 'local_pharmacy' },
          { id: 'pharmacist' as const, label: 'Pharmacist', icon: 'medication' },
          { id: 'driver' as const, label: 'Rider', icon: 'two_wheeler' },
        ].map((role) => {
          const active =
            (desktopView === 'all' ? mobileRole : desktopView) === role.id;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => {
                setMobileRole(role.id);
                if (desktopView !== 'all') setDesktopView(role.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                active ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {role.icon}
              </span>
              <span className="font-label text-[11px] leading-none whitespace-nowrap">
                {role.label}
              </span>
            </button>
          );
        })}
      </nav>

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
