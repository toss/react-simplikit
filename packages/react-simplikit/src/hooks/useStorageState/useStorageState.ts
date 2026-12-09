import { SetStateAction, useCallback, useRef, useSyncExternalStore } from 'react';

import { usePreservedReference } from '../usePreservedReference/index.ts';

import { safeLocalStorage, Storage } from './storage.ts';

type ToObject<T> = T extends unknown[] | Record<string, unknown> ? T : never;

export type Serializable<T> = T extends string | number | boolean ? T : ToObject<T>;

type StorageStateOptions<T> = {
  storage?: Storage;
  defaultValue?: T;
};

type StorageStateOptionsWithDefaultValue<T> = StorageStateOptions<T> & {
  defaultValue: T;
};

type StorageStateOptionsWithSerializer<T> = StorageStateOptions<T> & {
  serializer: (value: Serializable<T>) => string;
  deserializer: (value: string) => Serializable<T>;
};

type SerializableGuard<T extends readonly unknown[]> = T[0] extends unknown
  ? T
  : T[0] extends never
    ? 'Received a non-serializable value'
    : T;

const listeners = new Set<() => void>();

const emitListeners = () => {
  listeners.forEach(listener => listener());
};

function isPlainObject(value: unknown): value is Record<PropertyKey, unknown> {
  if (typeof value !== 'object') {
    return false;
  }

  const proto = Object.getPrototypeOf(value) as typeof Object.prototype | null;

  const hasObjectPrototype = proto === Object.prototype;

  if (!hasObjectPrototype) {
    return false;
  }

  return Object.prototype.toString.call(value) === '[object Object]';
}

const ensureSerializable = <T extends readonly unknown[]>(value: T): SerializableGuard<T> => {
  if (
    value[0] != null &&
    !['string', 'number', 'boolean'].includes(typeof value[0]) &&
    !(isPlainObject(value[0]) || Array.isArray(value[0]))
  ) {
    throw new Error('Received a non-serializable value');
  }

  return value as SerializableGuard<T>;
};

/**
 * @description
 * `useStorageState` is a React that functions like `useState` but persists the state value in browser storage.
 * The value is retained across page reloads and can be shared between tabs when using `localStorage`.
 *
 * @template T - The type of the stored value.
 * @param {string} key - The key used to store the value in storage.
 * @param {Object} [options] - Configuration options for storage behavior.
 * @param {Storage} [options.storage=localStorage] - The storage type (`localStorage` or `sessionStorage`). Defaults to `localStorage`.
 * @param {T} [options.defaultValue] - The initial value if no existing value is found.
 * @param {Function} [options.serializer] - A function to serialize the state value to a string.
 * @param {Function} [options.deserializer] - A function to deserialize the state value from a string.
 *
 * @returns {readonly [state: Serializable<T> | undefined, setState: (value: SetStateAction<Serializable<T> | undefined>) => void, refreshState: () => void]} A tuple:
 * - state `Serializable<T> | undefined` - The current state value retrieved from storage;
 * - setState `(value: SetStateAction<Serializable<T> | undefined>) => void` - A function to update and persist the state;
 * - refreshState `() => void` - A function to refresh the state from storage;
 * @example
 * // Counter with persistent state
 * import { useStorageState } from 'react-simplikit';
 *
 * function Counter() {
 *   const [count, setCount] = useStorageState<number>('counter', {
 *     defaultValue: 0,
 *   });
 *
 *   return <button onClick={() => setCount(prev => prev + 1)}>Count: {count}</button>;
 * }
 */
export function useStorageState<T>(
  key: string
): SerializableGuard<
  readonly [Serializable<T> | undefined, (value: SetStateAction<Serializable<T> | undefined>) => void, () => void]
>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptionsWithDefaultValue<T>
): SerializableGuard<readonly [Serializable<T>, (value: SetStateAction<Serializable<T>>) => void, () => void]>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptions<T>
): SerializableGuard<
  readonly [Serializable<T> | undefined, (value: SetStateAction<Serializable<T> | undefined>) => void, () => void]
>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptionsWithSerializer<T>
): SerializableGuard<
  readonly [Serializable<T> | undefined, (value: SetStateAction<Serializable<T> | undefined>) => void, () => void]
>;
export function useStorageState<T>(
  key: string,
  {
    storage = safeLocalStorage,
    defaultValue: rawDefaultValue,
    ...options
  }: StorageStateOptions<T> | StorageStateOptionsWithSerializer<T> = {}
): SerializableGuard<
  readonly [Serializable<T> | undefined, (value: SetStateAction<Serializable<T> | undefined>) => void, () => void]
> {
  // Without `'use no memo'`, React Compiler throws when `panicThreshold` is not `'none'`
  // because `cache.current` is read from `getSnapshot`, which `useSyncExternalStore` calls
  // during render. Belongs on this implementation signature — the overload declarations
  // above have no body to carry a directive.
  'use no memo';

  const { value: defaultValue } = usePreservedReference({ value: rawDefaultValue });
  const serializedDefaultValue = defaultValue as Serializable<T>;
  const serializer = 'serializer' in options ? options.serializer : JSON.stringify;
  const deserializer = 'deserializer' in options ? options.deserializer : JSON.parse;
  const cache = useRef<{
    key: string;
    defaultValue: T | undefined;
    deserializer: (value: string) => Serializable<T>;
    data: string | null;
    parsed: Serializable<T> | undefined;
  }>({
    key,
    defaultValue,
    deserializer,
    data: null,
    parsed: serializedDefaultValue,
  });

  const getSnapshot = useCallback(() => {
    const data = storage.get(key);
    const current = cache.current;

    if (
      data !== current.data ||
      key !== current.key ||
      defaultValue !== current.defaultValue ||
      deserializer !== current.deserializer
    ) {
      try {
        current.parsed = data != null ? deserializer(data) : defaultValue;
      } catch {
        current.parsed = serializedDefaultValue;
      }
      current.data = data;
      current.key = key;
      current.defaultValue = defaultValue;
      current.deserializer = deserializer;
    }

    return current.parsed;
  }, [defaultValue, deserializer, key, serializedDefaultValue, storage]);

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      listeners.add(onStoreChange);

      const handler = (event: StorageEvent) => {
        if (event.key == null || event.key === key) {
          onStoreChange();
        }
      };

      window.addEventListener('storage', handler);

      return () => {
        listeners.delete(onStoreChange);
        window.removeEventListener('storage', handler);
      };
    },
    [key]
  );

  const storageState = useSyncExternalStore<Serializable<T> | undefined>(
    subscribe,
    () => getSnapshot(),
    () => serializedDefaultValue
  );

  const setStorageState = useCallback(
    (value: SetStateAction<Serializable<T> | undefined>) => {
      const nextValue = typeof value === 'function' ? value(getSnapshot()) : value;

      if (nextValue == null) {
        storage.remove(key);
      } else {
        storage.set(key, serializer(nextValue));
      }
      emitListeners();
    },
    [getSnapshot, key, serializer, storage]
  );

  // Only notifies subscribers so they re-read storage. Writing the snapshot back would persist `defaultValue`.
  const refreshStorageState = emitListeners;

  /* eslint-disable-next-line react-hooks/refs -- the two callbacks close over `cache` through
     `getSnapshot`, so the rule treats handing them to any function as a possible ref read
     during render. `ensureSerializable` only inspects element 0 — `storageState`, a plain
     value — and never calls them; passing either callback alone reproduces the report. */
  return ensureSerializable([storageState, setStorageState, refreshStorageState] as const);
}
