import type { MedisinaState } from '../types';
import { formatNowTime } from '../seedData';

/** Reminder domain — pure `(state, payload) => state` transitions. */

export function markReminderTaken(state: MedisinaState, reminderId: string): MedisinaState {
  const nowTime = formatNowTime();
  return {
    ...state,
    reminders: state.reminders.map((r) =>
      r.id === reminderId
        ? { ...r, status: 'taken' as const, statusBadge: `Taken ${nowTime}` }
        : r
    ),
  };
}

export function snoozeReminder(state: MedisinaState, reminderId: string): MedisinaState {
  return {
    ...state,
    reminders: state.reminders.map((r) =>
      r.id === reminderId
        ? { ...r, status: 'snoozed' as const, statusBadge: 'Snoozed 15m' }
        : r
    ),
  };
}
