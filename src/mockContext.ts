import type { IAppContext } from '@toolbox/sdk';

type Listener = (payload: any) => void;

export default function createMockContext(): IAppContext {
  const listeners = new Map<string, Set<Listener>>();

  return {
    storage: {
      async get<T>(key: string): Promise<T | null> {
        try {
          const raw = localStorage.getItem(`pm-cockpit-dev:${key}`);
          return raw ? (JSON.parse(raw) as T) : null;
        } catch {
          return null;
        }
      },
      async save<T>(key: string, data: T): Promise<void> {
        localStorage.setItem(`pm-cockpit-dev:${key}`, JSON.stringify(data));
      }
    },
    eventBus: {
      emit(event: string, payload: any) {
        listeners.get(event)?.forEach((handler) => handler(payload));
      },
      on(event: string, callback: Listener) {
        const set = listeners.get(event) ?? new Set<Listener>();
        set.add(callback);
        listeners.set(event, set);
      },
      off(event: string, callback: Listener) {
        listeners.get(event)?.delete(callback);
      }
    },
    theme: 'light',
    runtimeConfig: {}
  };
}
