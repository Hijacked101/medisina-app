import type { MedisinaState } from '../types';
import { formatNowTime } from '../seedData';

/** Chat domain — pure `(state, payload) => state` transitions. */

export function sendPharmaMessage(
  state: MedisinaState,
  sender: 'customer' | 'pharmacist',
  text: string
): MedisinaState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  return {
    ...state,
    pharmaMessages: [
      ...state.pharmaMessages,
      { id: `pm-${Date.now()}`, sender, text: trimmed, timestamp: formatNowTime() },
    ],
  };
}

export function sendDriverMessage(
  state: MedisinaState,
  sender: 'customer' | 'driver',
  text: string
): MedisinaState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  return {
    ...state,
    driverMessages: [
      ...state.driverMessages,
      { id: `dm-${Date.now()}`, sender, text: trimmed, timestamp: formatNowTime() },
    ],
  };
}
