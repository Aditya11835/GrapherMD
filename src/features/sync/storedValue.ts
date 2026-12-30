// A value kept in localStorage and shared live between the app's windows through the storage event,
// so a change made in the settings window reaches the workspace at once.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';

export interface StoredValue<Value> {
  get(): Value;
  set(value: Value): void;
  subscribe(listener: () => void): () => void;
  use(): Value;
}

export function createStoredValue<Value>(storageKey: string, parse: (storedText: string | null) => Value): StoredValue<Value> {
  const store = createStore<{ value: Value }>({ value: parse(localStorage.getItem(storageKey)) });
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey) store.setState({ value: parse(event.newValue) });
  });
  const get = () => store.getState().value;
  return {
    get,
    set: (value) => {
      localStorage.setItem(storageKey, JSON.stringify(value));
      store.setState({ value });
    },
    subscribe: store.subscribe,
    use: () => useSyncExternalStore(store.subscribe, get),
  };
}

export function parseJson(storedText: string | null): unknown {
  if (storedText === null) return null;
  try {
    return JSON.parse(storedText);
  } catch {
    return null;
  }
}
