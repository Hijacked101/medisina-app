import React, { useState } from 'react';

export type DemoRole = 'customer' | 'pharmacist' | 'driver';

const DEMO_ACCOUNTS: Record<DemoRole, { label: string; username: string; password: string; icon: string }> = {
  customer: { label: 'Customer', username: 'customer@demo.invalid', password: 'demo-only', icon: 'person' },
  pharmacist: { label: 'Pharmacist', username: 'pharmacist@demo.invalid', password: 'demo-only', icon: 'medication' },
  driver: { label: 'Driver', username: 'driver@demo.invalid', password: 'demo-only', icon: 'two_wheeler' },
};

type LoginProps =
  /** Local demo: pick a role, no real authentication (used when Supabase isn't configured). */
  | { mode?: 'demo'; onEnter: (role: DemoRole) => void; onSignIn?: never }
  /** Real sign-in: resolves to an error message, or null on success. The role comes from the server. */
  | {
      mode: 'live';
      onSignIn: (email: string, password: string) => Promise<string | null>;
      /**
       * Creates an account. Pharmacist/driver are requests that staff approve; the account starts as a customer.
       * `needsConfirmation` = the user must click an emailed link before signing in.
       */
      onSignUp: (
        name: string,
        email: string,
        password: string,
        accountType: DemoRole
      ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
      onEnter?: never;
    };

const MIN_PASSWORD_LENGTH = 8;

export const DemoLogin: React.FC<LoginProps> = (props) => {
  const live = props.mode === 'live';
  const [role, setRole] = useState<DemoRole>('customer');
  const [view, setView] = useState<'signin' | 'register'>('signin');
  const registering = live && view === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accountType, setAccountType] = useState<DemoRole>('customer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const account = DEMO_ACCOUNTS[role];

  const switchView = (next: 'signin' | 'register') => {
    setView(next);
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirm('');
  };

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
            <h1 className="font-display text-display-md text-on-surface">{registering ? 'Create account' : live ? 'Sign in' : 'Demo sign in'}</h1>
            <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
              {registering
                ? 'Choose your account type.'
                : live
                ? 'Use your Medisina account.'
                : 'Choose a role to open its test workspace.'}
            </p>
          </div>

          {!live && (
          <div className="mt-gutter-xl rounded-md border border-warning/30 bg-warning-container px-gutter-md py-gutter-sm text-center">
            <p className="font-label text-label-sm text-on-warning-container">Demo only. These public test values do not authenticate a real account.</p>
          </div>
          )}

          {!live && (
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
          )}

          <form
            className="mt-gutter-xl flex flex-col gap-gutter-md"
            onSubmit={async (event) => {
              event.preventDefault();
              if (props.mode !== 'live') {
                props.onEnter(role);
                return;
              }
              setError(null);
              setNotice(null);

              if (registering) {
                if (password !== confirm) return setError('Passwords do not match.');
                setBusy(true);
                const result = await props.onSignUp(name.trim(), email.trim(), password, accountType);
                setBusy(false);
                if (result.error) return setError(result.error);
                if (result.needsConfirmation) {
                  switchView('signin');
                  setNotice('Account created. Check your email to confirm it, then sign in.');
                }
                return; // no confirmation needed: signed in already, this screen unmounts
              }

              setBusy(true);
              const message = await props.onSignIn(email.trim(), password);
              setBusy(false); // on success this screen unmounts, so only failures land here
              if (message) setError(message);
            }}
          >
            {registering && (
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                Full name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={80}
                  autoComplete="name"
                  className="min-h-[52px] rounded-md bg-surface-container-low px-gutter-md font-body text-body-md text-on-surface"
                />
              </label>
            )}
            <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
              {live ? 'Email' : 'Username'}
              <input
                value={live ? email : account.username}
                onChange={(event) => setEmail(event.target.value)}
                readOnly={!live}
                required={live}
                type={live ? 'email' : 'text'}
                autoComplete="username"
                className="min-h-[52px] rounded-md bg-surface-container-low px-gutter-md font-body text-body-md text-on-surface"
              />
            </label>
            {registering && (
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                Account type
                <select
                  value={accountType}
                  onChange={(event) => setAccountType(event.target.value as DemoRole)}
                  className="min-h-[52px] rounded-md bg-surface-container-low px-gutter-md font-body text-body-md text-on-surface"
                >
                  <option value="customer">Customer</option>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="driver">Driver</option>
                </select>
                {accountType !== 'customer' && (
                  <span className="font-body text-[11px] text-on-surface-variant">
                    Pharmacist and driver accounts need approval. You can use Medisina as a customer until yours is approved.
                  </span>
                )}
              </label>
            )}
            <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
              Password
              <input
                value={live ? password : account.password}
                onChange={(event) => setPassword(event.target.value)}
                readOnly={!live}
                required={live}
                type="password"
                autoComplete={registering ? 'new-password' : 'current-password'}
                minLength={registering ? MIN_PASSWORD_LENGTH : undefined}
                className="min-h-[52px] rounded-md bg-surface-container-low px-gutter-md font-body text-body-md text-on-surface"
              />
            </label>
            {registering && (
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                Confirm password
                <input
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  className="min-h-[52px] rounded-md bg-surface-container-low px-gutter-md font-body text-body-md text-on-surface"
                />
                <span className="font-body text-[11px] text-on-surface-variant">At least {MIN_PASSWORD_LENGTH} characters.</span>
              </label>
            )}
            {notice && (
              <p role="status" className="rounded-md bg-primary-container px-gutter-md py-gutter-sm font-label text-label-sm text-on-primary-container">
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-md bg-error-container px-gutter-md py-gutter-sm font-label text-label-sm text-on-error-container">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="mt-gutter-sm min-h-[52px] rounded-md bg-primary px-gutter-lg font-label text-label-lg text-on-primary transition-colors hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60">
              {registering
                ? busy ? 'Creating account…' : 'Create account'
                : live ? (busy ? 'Signing in…' : 'Sign in') : `Continue as ${account.label}`}
            </button>
          </form>

          {live && (
            <p className="mt-gutter-lg text-center font-body text-label-sm text-on-surface-variant">
              {registering ? 'Already have an account?' : 'New to Medisina?'}{' '}
              <button
                type="button"
                onClick={() => switchView(registering ? 'signin' : 'register')}
                className="font-label text-primary underline underline-offset-2"
              >
                {registering ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          )}

          {!live && (
          <p className="mt-gutter-lg text-center font-body text-label-sm text-on-surface-variant">
            Demo mode runs without a backend — nothing you enter is saved. Configure Supabase and the API to run live.
          </p>
          )}
        </div>
      </section>
    </main>
  );
};
