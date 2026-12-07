type StateUpdate<State> = Partial<State> | ((currentState: State) => Partial<State>);

export interface Store<State> {
  getState: () => State;
  setState: (update: StateUpdate<State>) => void;
  subscribe: (listener: () => void) => () => void;
}

// Minimal external store for React's useSyncExternalStore; keeps hot state out of component trees.
export function createStore<State extends object>(initialState: State): Store<State> {
  let state = initialState;
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    setState: (update) => {
      const patch = typeof update === 'function' ? update(state) : update;
      state = { ...state, ...patch };
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
