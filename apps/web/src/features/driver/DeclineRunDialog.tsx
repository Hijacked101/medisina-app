import React, { useState } from 'react';

const DECLINE_REASONS = [
  'Vehicle issue',
  'Unable to reach pickup location',
  'Schedule conflict',
  'Delivery details are incomplete',
  'Other',
] as const;

interface DeclineRunDialogProps {
  subject: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export const DeclineRunDialog: React.FC<DeclineRunDialogProps> = ({
  subject,
  onCancel,
  onConfirm,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(DECLINE_REASONS[0]);
  const [otherReason, setOtherReason] = useState('');
  const [error, setError] = useState('');

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const reason = selectedReason === 'Other' ? otherReason.trim() : selectedReason;
    if (!reason) {
      setError('Enter a reason to confirm the withdrawal.');
      return;
    }
    onConfirm(reason);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-gutter-md sm:items-center">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="decline-run-title"
        onSubmit={submit}
        className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-xl"
      >
        <div className="flex items-start gap-gutter-sm">
          <span className="material-symbols-outlined text-error" aria-hidden="true">
            assignment_return
          </span>
          <div>
            <h2 id="decline-run-title" className="font-headline text-title-lg text-on-surface">
              Withdraw {subject}?
            </h2>
            <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
              The unpicked delivery will return to the available queue. Choose a reason.
            </p>
          </div>
        </div>

        <fieldset className="mt-gutter-md flex flex-col gap-gutter-xs">
          <legend className="mb-gutter-xs font-label text-label-md text-on-surface">
            Reason for withdrawing
          </legend>
          {DECLINE_REASONS.map((reason) => (
            <label
              key={reason}
              className="flex min-h-[44px] items-center gap-gutter-sm rounded-md border border-outline-variant px-gutter-md font-body text-body-md text-on-surface"
            >
              <input
                type="radio"
                name="decline-reason"
                value={reason}
                checked={selectedReason === reason}
                onChange={() => {
                  setSelectedReason(reason);
                  setError('');
                }}
                className="accent-primary"
              />
              {reason}
            </label>
          ))}
        </fieldset>

        {selectedReason === 'Other' && (
          <label className="mt-gutter-md block font-label text-label-sm text-on-surface">
            Please explain
            <textarea
              autoFocus
              value={otherReason}
              onChange={(event) => {
                setOtherReason(event.target.value);
                setError('');
              }}
              maxLength={200}
              rows={3}
              className="mt-gutter-xs w-full rounded-md border border-outline-variant bg-surface-container-low p-gutter-md font-body text-body-md text-on-surface"
              placeholder="Enter your reason"
            />
          </label>
        )}

        {error && (
          <p role="alert" className="mt-gutter-sm font-body text-label-sm text-error">
            {error}
          </p>
        )}

        <div className="mt-gutter-lg flex gap-gutter-sm">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] flex-1 rounded-md border border-outline-variant font-label text-label-md text-on-surface"
          >
            Keep delivery
          </button>
          <button
            type="submit"
            className="min-h-[48px] flex-1 rounded-md bg-error px-gutter-sm font-label text-label-md text-on-error"
          >
            Withdraw delivery
          </button>
        </div>
      </form>
    </div>
  );
};
