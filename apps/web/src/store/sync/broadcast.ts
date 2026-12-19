import type { SyncEnvelope, SyncTransport } from './types';

const CHANNEL_NAME = 'medisina-local-demo-v1';

export function createBroadcastTransport(): SyncTransport {
  if (typeof BroadcastChannel === 'undefined') {
    return { post: () => undefined, subscribe: () => () => undefined, close: () => undefined };
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);
  return {
    post: (envelope: SyncEnvelope) => channel.postMessage(envelope),
    subscribe: (handler) => {
      const listener = (event: MessageEvent<unknown>) => handler(event.data);
      channel.addEventListener('message', listener);
      return () => channel.removeEventListener('message', listener);
    },
    close: () => channel.close(),
  };
}
