import React, { useState } from 'react';

export type DemoRole = 'customer' | 'pharmacist' | 'driver';

const DEMO_ACCOUNTS: Record<DemoRole, { label: string; username: string; password: string; icon: string }> = {
  customer: { label: 'Customer', username: 'customer@demo.invalid', password: 'demo-only', icon: 'person' },
  pharmacist: { label: 'Pharmacist', username: 'pharmacist@demo.invalid', password: 'demo-only', icon: 'medication' },
  driver: { label: 'Driver', username: 'driver@demo.invalid', password: 'demo-only', icon: 'two_wheeler' },
};

export const DemoLogin: React.FC<{ onEnter: (role: DemoRole) => void }> = ({ onEnter }) => {
  const [role, setRole] = useState<DemoRole>('customer');
  const account = DEMO_ACCOUNTS[role];

  return (
    <main className="min-h-screen bg-surface flex flex-col">
      <div className="min-h-[35vh] bg-primary text-on-primary flex items-center justify-center px-gutter-lg py-section">
        <div className="text-center">
          <div className="mx-auto mb-gutter-lg grid size-20 place-items-center rounded-3xl bg-white text-primary shadow-lg">
            <span className="material-symbols-outlined text-[42px]" aria-hidden="true">local_pharmacy</span>
          </div>
          <p className="font-label text-label-sm uppercase tracking-[0.18em] text-white/80">Medisina</p>
          <p className="mt-2 font-body text-body-md text-white/85">Local medicine access, made clearer.</p>
        </div>
      </div>

      <section className="relative -mt-8 flex-1 rounded-t-[32px] bg-surface-container-lowest px-gutter-lg pb-section pt-section shadow-[0_-8px_32px_rgba(20,35,90,0.08)] sm:mx-auto sm:mt-[-32px] sm:w-full sm:max-w-md sm:rounded-t-[32px] sm:px-section">
        <div className="mx-auto max-w-sm">
          <div className="text-center">
            <h1 className="font-display text-display-md text-on-surface">Demo sign in</h1>
            <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">Choose a role to open its test workspace.</p>
          </div>

          <div className="mt-gutter-xl rounded-md border border-warning/30 bg-warning-container px-gutter-md py-gutter-sm text-center">
            <p className="font-label text-label-sm text-on-warning-container">Demo only. These public test values do not authenticate a real account.</p>
          </div>

          <div className="mt-gutter-xl grid grid-cols-3 gap-gutter-sm" aria-label="Choose demo role">
            {(Object.keys(DEMO_ACCOUNTS) as DemoRole[]).map((item) => {
              const selected = role === item;
              const option = DEMO_ACCOUNTS[item];
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setRole(item)}
                  className={`flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-md border px-1 text-center transition-colors ${selected ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary/50'}`}
                >
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">{option.icon}</span>
                  <span className="font-label text-[11px] leading-tight">{option.label}</span>
                </button>
              );
            })}
          </div>

          <form
            className="mt-gutter-xl flex flex-col gap-gutter-md"
            onSubmit={(event) => {
              event.preventDefault();
              onEnter(role);
            }}
          >
            <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
              Username
              <input value={account.username} readOnly autoComplete="username" className="min-h-[52px] rounded-md bg-surface-container-low px-gutter-md font-body text-body-md text-on-surface" />
            </label>
            <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
              Password
              <input value={account.password} readOnly type="password" autoComplete="current-password" className="min-h-[52px] rounded-md bg-surface-container-low px-gutter-md font-body text-body-md text-on-surface" />
            </label>
            <button type="submit" className="mt-gutter-sm min-h-[52px] rounded-md bg-primary px-gutter-lg font-label text-label-lg text-on-primary transition-colors hover:bg-primary-container hover:text-on-primary-container">
              Continue as {account.label}
            </button>
          </form>

          <p className="mt-gutter-lg text-center font-body text-label-sm text-on-surface-variant">
            Demo data stays in this browser. Cross-device sharing is not connected.
          </p>
        </div>
      </section>
    </main>
  );
};
