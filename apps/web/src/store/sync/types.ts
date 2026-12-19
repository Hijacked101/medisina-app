import type { MedisinaState } from '../types';

export interface SyncEnvelope {
  version: 1;
  source: string;
  revision: number;
  state: MedisinaState;
}

export interface SyncTransport {
  post(envelope: SyncEnvelope): void;
  subscribe(handler: (value: unknown) => void): () => void;
  close(): void;
}

export interface LocalDemoSync {
  publish(state: MedisinaState): void;
  start(): () => void;
}
