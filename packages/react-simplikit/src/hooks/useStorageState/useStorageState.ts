import { SetStateAction, useCallback, useInsertionEffect, useMemo, useRef, useSyncExternalStore } from 'react';

import { usePreservedReference } from '../usePreservedReference/index.ts';

import { safeLocalStorage } from './safeLocalStorage.ts';
import { StorageAdapter } from './storage.ts';

type StorageStateOptions<T> = {
  storage?: StorageAdapter;
  defaultValue?: T;
};

type StorageStateCodec<T> = {
  serializer: (value: T) => string;
  deserializer: (value: string) => T;
};

/** Rejects a lone `serializer` or `deserializer`, which would write and read in different formats. */
type WithoutCodec = {
  serializer?: never;
  deserializer?: never;
};

type StorageStateActions<V> = {
  setValue: (value: SetStateAction<V>) => void;
  refresh: () => void;
};

type StorageStateResult<V> = readonly [V, StorageStateActions<V>];

/** The listener of every mounted hook, with the key it reads. */
const listeners = new Map<() => void, string>();

const emitListeners = () => {
  listeners.forEach((_, listener) => listener());
};

/**
 * One `window` listener serves every hook. The browser runs microtasks between separate listeners,
 * so React would commit each hook on its own.
 */
function handleStorageEvent(event: StorageEvent) {
  listeners.forEach((key, listener) => {
    if (event.key == null || event.key === key) {
      listener();
    }
  });
}

function isUpdater<V>(value: SetStateAction<V>): value is (prevState: V) => V {
  return typeof value === 'function';
}

function isPlainObject(value: object): boolean {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Returns the path to the first value that would not survive `JSON.stringify` and `JSON.parse` unchanged, or `null`.
 * `undefined` is allowed only as an object property, which JSON drops just like a missing key.
 * The path is built only on failure, so a valid value costs one walk with no string work.
 */
function findNonJsonPath(value: unknown): Array<string | number> | null {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? null : [];
  }

  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index++) {
      const path = findNonJsonPath(value[index]);
      if (path !== null) {
        return [index, ...path];
      }
    }
    return null;
  }

  if (typeof value === 'object' && isPlainObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      const path = item === undefined ? null : findNonJsonPath(item);
      if (path !== null) {
        return [key, ...path];
      }
    }
    return null;
  }

  return [];
}

function assertJson(value: unknown, name: string): void {
  const path = findNonJsonPath(value);

  if (path !== null) {
    const location = path.map(part => (typeof part === 'number' ? `[${part}]` : `.${part}`)).join('');
    throw new Error(`${name}${location} is not JSON-serializable. Pass serializer and deserializer.`);
  }
}

/**
 * @description
 * `useStorageState` is a React hook that functions like `useState` but persists the state value in browser storage.
 * The value is retained across page reloads and can be shared between tabs when using `localStorage`.
 *
 * Without `serializer` and `deserializer`, the value is stored as JSON and must be JSON-serializable all the way down:
 * a `Date`, `Map`, class instance or function anywhere in it throws when it is set, and `defaultValue` is checked on mount.
 * Pass both functions to store any other type. The stored string is not validated when it is read back.
 * The value read back is reused until the stored string changes, so call `refresh` when `deserializer` changes what it returns.
 *
 * @template T - The type of the stored value.
 * @param {string} key - The key used to store the value in storage.
 * @param {Object} [options] - Configuration options for storage behavior.
 * @param {StorageAdapter} [options.storage=safeLocalStorage] - Where the value is stored. Pass `safeSessionStorage` to keep it in `sessionStorage`. Both fall back to memory when the browser storage is unavailable.
 * @param {T} [options.defaultValue] - The initial value if no existing value is found.
 * @param {(value: T) => string} [options.serializer] - Converts the value to a string. Pass it together with `deserializer`.
 * @param {(value: string) => T} [options.deserializer] - Converts the stored string back to a value. Pass it together with `serializer`.
 *
 * @returns {readonly [state: T | undefined, actions: StorageStateActions<T | undefined>]} A tuple containing the state and actions to change it.
 * - state `T | undefined` - The current state value retrieved from storage. It is `T` when `defaultValue` is given;
 * - actions.setValue `(value: SetStateAction<T | undefined>) => void` - A function to update and persist the state;
 * - actions.refresh `() => void` - Reads the value from storage again without writing to it;
 * @example
 * // Counter with persistent state
 * import { useStorageState } from 'react-simplikit';
 *
 * function Counter() {
 *   const [count, { setValue }] = useStorageState('counter', {
 *     defaultValue: 0,
 *   });
 *
 *   return <button onClick={() => setValue(prev => prev + 1)}>Count: {count}</button>;
 * }
 */
export function useStorageState<T>(key: string): StorageStateResult<T | undefined>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptions<T> & StorageStateCodec<T> & { defaultValue: T }
): StorageStateResult<T>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptions<T> & StorageStateCodec<T>
): StorageStateResult<T | undefined>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptions<T> & WithoutCodec & { defaultValue: T }
): StorageStateResult<T>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptions<T> & WithoutCodec
): StorageStateResult<T | undefined>;
export function useStorageState<T>(
  key: string,
  options: StorageStateOptions<T> & Partial<StorageStateCodec<T>> = {}
): StorageStateResult<T | undefined> {
  // Without `'use no memo'`, React Compiler throws when `panicThreshold` is not `'none'`
  // because `cache.current` is read from `getSnapshot`, which `useSyncExternalStore` calls
  // during render. Belongs on this implementation signature — the overload declarations
  // above have no body to carry a directive.
  'use no memo';

  const { storage = safeLocalStorage, serializer, deserializer } = options;
  // Both functions are picked by one condition so a value is never written in one format and read in another.
  const codec = serializer !== undefined && deserializer !== undefined ? { serializer, deserializer } : null;
  // An inline object default is a new reference on every render, so it is compared in its encoded form
  // to keep the snapshot stable.
  const { value: defaultValue } = usePreservedReference(
    { value: options.defaultValue },
    { equalityFn: isSameDefaultValue }
  );

  // `data` is `undefined` on mount and after `refresh`, a value storage never returns, so the next
  // snapshot always runs the branch below and checks `defaultValue`, even when storage holds a value.
  const cache = useRef<{
    key: string;
    defaultValue: T | undefined;
    data: string | null | undefined;
    parsed: T | undefined;
  }>({
    key,
    defaultValue,
    data: undefined,
    parsed: defaultValue,
  });

  // Runs during render, so it reads this render's options instead of a ref that effects update later.
  const getSnapshot = () => {
    const data = storage.get(key);
    const current = cache.current;

    if (data !== current.data || key !== current.key || defaultValue !== current.defaultValue) {
      const isFirstRead = current.data === undefined;
      const fallsBackToDefault = data == null;

      if (codec === null && defaultValue !== undefined && (isFirstRead || fallsBackToDefault)) {
        assertJson(defaultValue, 'defaultValue');
      }

      try {
        current.parsed = data != null ? deserialize(data) : defaultValue;
      } catch {
        current.parsed = defaultValue;
      }
      current.data = data;
      current.key = key;
      current.defaultValue = defaultValue;
    }

    return current.parsed;
  };

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (listeners.size === 0) {
        window.addEventListener('storage', handleStorageEvent);
      }
      listeners.set(onStoreChange, key);

      return () => {
        listeners.delete(onStoreChange);
        if (listeners.size === 0) {
          window.removeEventListener('storage', handleStorageEvent);
        }
      };
    },
    [key]
  );

  const storageState = useSyncExternalStore<T | undefined>(subscribe, getSnapshot, () => defaultValue);

  // Insertion effects run before every layout and passive effect, so a child effect that calls
  // `setValue` in the commit that changed `key` or the serializer already sees this render's values.
  const latest = useRef({ writeValue });
  useInsertionEffect(function syncLatestRender() {
    latest.current = { writeValue };
  });

  // Reads through `latest`, so `actions` stays stable even when the options are passed inline.
  const actions = useMemo<StorageStateActions<T | undefined>>(
    () => ({
      setValue: value => latest.current.writeValue(value),
      // Reads storage again without writing to it, so a stored function is never run as an updater
      // and a value read with a previous deserializer is never written back.
      refresh: () => {
        cache.current.data = undefined;
        emitListeners();
      },
    }),
    []
  );

  return [storageState, actions] as const;

  function writeValue(value: SetStateAction<T | undefined>) {
    const nextValue = isUpdater(value) ? value(getSnapshot()) : value;

    if (nextValue == null) {
      storage.remove(key);
    } else {
      storage.set(key, serialize(nextValue));
    }
    emitListeners();
  }

  function serialize(value: T, name = 'value'): string {
    if (codec !== null) {
      return codec.serializer(value);
    }
    assertJson(value, name);
    return JSON.stringify(value);
  }

  function isSameDefaultValue(a: { value: T | undefined }, b: { value: T | undefined }): boolean {
    if (a.value === b.value) {
      return true;
    }
    if (a.value === undefined || b.value === undefined) {
      return false;
    }
    return serialize(a.value, 'defaultValue') === serialize(b.value, 'defaultValue');
  }

  function deserialize(data: string): T {
    return codec !== null ? codec.deserializer(data) : JSON.parse(data);
  }
}
