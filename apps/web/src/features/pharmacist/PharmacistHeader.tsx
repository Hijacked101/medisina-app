import React from 'react';
import { PHARMACY_PROFILE } from './constants';

interface PharmacistHeaderProps {
  smsFallbackActive: boolean;
  onToggleSmsFallback: () => void;
}

/** Pharmacy identity header with explicit local-demo status and interactive SMS fallback toggle. */
export const PharmacistHeader: React.FC<PharmacistHeaderProps> = ({
  smsFallbackActive,
  onToggleSmsFallback,
}) => (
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

    <div className="flex items-center gap-gutter-xs shrink-0">
      <button
        type="button"
        aria-pressed={smsFallbackActive}
        onClick={onToggleSmsFallback}
        className={`inline-flex items-center gap-1 min-h-[36px] px-gutter-sm py-gutter-xs rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
          smsFallbackActive
            ? 'bg-warning-container text-on-warning-container'
            : 'bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high'
        }`}
      >
        <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
          sms
        </span>
        <span>{smsFallbackActive ? 'SMS Fallback Active' : 'SMS Ready'}</span>
      </button>
      <span className="hidden sm:inline-flex shrink-0 rounded-full bg-warning-container px-gutter-sm py-gutter-xs font-label text-label-sm text-on-warning-container">
        Demo mode
      </span>
    </div>
  </header>
);
