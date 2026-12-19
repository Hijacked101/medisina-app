import React from 'react';
import { PHARMACY_PROFILE } from './constants';

/** Pharmacy identity header with an explicit local-demo status. */
export const PharmacistHeader: React.FC = () => (
  <header className="sticky top-0 z-10 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
    <div className="flex items-center gap-gutter-sm min-w-0">
      <div className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
          medication
        </span>
      </div>
      <div className="min-w-0">
        <h2 className="font-headline text-title-md text-on-surface truncate">
          {PHARMACY_PROFILE.name}
        </h2>
        <p className="font-mono text-mono-sm text-on-surface-variant truncate">
          {PHARMACY_PROFILE.ltoNumber}
        </p>
      </div>
    </div>

    <span className="shrink-0 rounded-full bg-warning-container px-gutter-sm py-gutter-xs font-label text-label-sm text-on-warning-container">Demo mode</span>
  </header>
);
