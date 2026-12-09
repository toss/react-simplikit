import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import {
  generateSessionStorage,
  generateStorage,
  LocalStorage,
  MemoStorage,
  safeLocalStorage,
  safeSessionStorage,
  SessionStorage,
  Storage,
} from './storage.ts';
import { useStorageState } from './useStorageState.ts';

describe('Storage', () => {
  describe('MemoStorage', () => {
    let storage: MemoStorage;

    beforeEach(() => {
      storage = new MemoStorage();
    });

    it('should set and get value', async () => {
      storage.set('key', 'value');
      expect(storage.get('key')).toBe('value');
    });

    it('should return null for non-existent key', async () => {
      expect(storage.get('non-existent')).toBeNull();
    });

    it('should remove value', async () => {
      storage.set('key', 'value');
      storage.remove('key');
      expect(storage.get('key')).toBeNull();
    });

    it('should clear all values', async () => {
      storage.set('key1', 'value1');
      storage.set('key2', 'value2');
      storage.clear();
      expect(storage.get('key1')).toBeNull();
      expect(storage.get('key2')).toBeNull();
    });
  });

  describe('LocalStorage', () => {
    let storage: LocalStorage;

    beforeEach(() => {
      localStorage.clear();
      storage = new LocalStorage();
    });

    it('should check if localStorage is available', async () => {
      const originLocalStorage = window.localStorage;

      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      delete window.localStorage;

      const disabledLocalStorage = generateStorage();

      expect(disabledLocalStorage).toBeInstanceOf(MemoStorage);
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      window.localStorage = originLocalStorage;
    });

    it('should set and get value', async () => {
      storage.set('key', 'value');
      expect(storage.get('key')).toBe('value');
    });

    it('should return null for non-existent key', async () => {
      expect(storage.get('non-existent')).toBeNull();
    });

    it('should remove value', async () => {
      storage.set('key', 'value');
      storage.remove('key');
      expect(storage.get('key')).toBeNull();
    });

    it('should clear all values', async () => {
      storage.set('key1', 'value1');
      storage.set('key2', 'value2');
      storage.clear();
      expect(storage.get('key1')).toBeNull();
      expect(storage.get('key2')).toBeNull();
    });
  });

  describe('SessionStorage', () => {
    let storage: SessionStorage;

    beforeEach(() => {
      sessionStorage.clear();
      storage = new SessionStorage();
    });

    it('should check if sessionStorage is available', async () => {
      const originSessionStorage = window.sessionStorage;

      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      delete window.sessionStorage;

      const disabledSessionStorage = generateSessionStorage();

      expect(disabledSessionStorage).toBeInstanceOf(MemoStorage);

      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      window.sessionStorage = originSessionStorage;
    });

    it('should set and get value', async () => {
      storage.set('key', 'value');
      expect(storage.get('key')).toBe('value');
    });

    it('should return null for non-existent key', async () => {
      expect(storage.get('non-existent')).toBeNull();
    });

    it('should remove value', async () => {
      storage.set('key', 'value');
      storage.remove('key');
      expect(storage.get('key')).toBeNull();
    });

    it('should clear all values', async () => {
      storage.set('key1', 'value1');
      storage.set('key2', 'value2');
      storage.clear();
      expect(storage.get('key1')).toBeNull();
      expect(storage.get('key2')).toBeNull();
    });
  });
});

describe('useStorageState', () => {
  // 공통 테스트 함수
  const runCommonTests = (storage: Storage) => {
    it('is safe on server side rendering', () => {
      const result = renderHookSSR.serverOnly(() => useStorageState('test-key', { defaultValue: 'default', storage }));

      const [value] = result.current;
      expect(value).toBe('default');
    });

    it('should initialize without default value', async () => {
      const { result } = await renderHookSSR(() => useStorageState('test-key', { storage }));
      expect(result.current[0]).toBeUndefined();
    });

    it('should keep the same storage subscription across renders', async () => {
      const addEventListener = vi.spyOn(window, 'addEventListener');
      const removeEventListener = vi.spyOn(window, 'removeEventListener');
      const countStorageListeners = (spy: typeof addEventListener) =>
        spy.mock.calls.filter(([type]) => type === 'storage').length;

      const { rerender } = await renderHookSSR(
        ({ key }: { key: string }) => useStorageState(key, { defaultValue: 'default', storage }),
        { initialProps: { key: 'test-key' } }
      );
      const addedAfterMount = countStorageListeners(addEventListener);

      rerender({ key: 'test-key' });
      rerender({ key: 'test-key' });
      expect(countStorageListeners(addEventListener)).toBe(addedAfterMount);
      expect(countStorageListeners(removeEventListener)).toBe(0);

      rerender({ key: 'other-key' });
      expect(countStorageListeners(addEventListener)).toBe(addedAfterMount + 1);
      expect(countStorageListeners(removeEventListener)).toBe(1);

      addEventListener.mockRestore();
      removeEventListener.mockRestore();
    });

    it('should return the new defaultValue when it changes and the key is not stored', async () => {
      const { result, rerender } = await renderHookSSR(
        ({ defaultValue }: { defaultValue: string }) => useStorageState('test-key', { defaultValue, storage }),
        { initialProps: { defaultValue: 'first' } }
      );
      expect(result.current[0]).toBe('first');

      rerender({ defaultValue: 'second' });
      expect(result.current[0]).toBe('second');
    });

    it('should return the defaultValue of the new key when switching between keys that are not stored', async () => {
      const { result, rerender } = await renderHookSSR(
        ({ key }: { key: string }) => useStorageState(key, { defaultValue: key === 'first-key' ? 1 : 2, storage }),
        { initialProps: { key: 'first-key' } }
      );
      expect(result.current[0]).toBe(1);

      rerender({ key: 'second-key' });
      expect(result.current[0]).toBe(2);
    });

    it('should keep the same reference when an inline object defaultValue is structurally equal', async () => {
      const { result, rerender } = await renderHookSSR(() =>
        useStorageState<{ count: number }>('test-key', { defaultValue: { count: 0 }, storage })
      );
      const first = result.current[0];

      rerender();
      rerender();
      expect(result.current[0]).toBe(first);
    });

    it('should keep the same deserialized reference across renders when an inline object defaultValue is given', async () => {
      storage.set('test-key', JSON.stringify({ count: 5 }));
      const { result, rerender } = await renderHookSSR(() =>
        useStorageState<{ count: number }>('test-key', { defaultValue: { count: 0 }, storage })
      );
      const first = result.current[0];
      expect(first).toEqual({ count: 5 });

      rerender();
      rerender();
      expect(result.current[0]).toBe(first);
    });

    it('should read the stored value of the new key when the key changes', async () => {
      storage.set('second-key', JSON.stringify('stored'));
      const { result, rerender } = await renderHookSSR(
        ({ key }: { key: string }) => useStorageState<string>(key, { defaultValue: 'default', storage }),
        { initialProps: { key: 'first-key' } }
      );
      expect(result.current[0]).toBe('default');

      rerender({ key: 'second-key' });
      expect(result.current[0]).toBe('stored');
    });

    it('should initialize with default value', async () => {
      const defaultValue = 'default';
      const { result } = await renderHookSSR(() => useStorageState('test-key', { defaultValue, storage }));
      expect(result.current[0]).toBe(defaultValue);
    });

    it('should set and get value', async () => {
      const { result } = await renderHookSSR(() => useStorageState<string>('test-key', { storage }));
      await act(async () => {
        result.current[1]('new value');
      });
      expect(result.current[0]).toBe('new value');
    });

    it('should update value using function', async () => {
      const { result } = await renderHookSSR(() => useStorageState<number>('test-key', { defaultValue: 0, storage }));
      await act(async () => {
        result.current[1](prev => prev + 1);
      });
      expect(result.current[0]).toBe(1);
    });

    it('should sync between multiple hooks with same key', async () => {
      const { result: result1 } = await renderHookSSR(() => useStorageState<string>('test-key', { storage }));
      const { result: result2 } = await renderHookSSR(() => useStorageState<string>('test-key', { storage }));

      await act(async () => {
        result1.current[1]('updated value');
      });

      expect(result2.current[0]).toBe('updated value');
    });

    it('should refresh storage state', async () => {
      const { result } = await renderHookSSR(() => useStorageState('test-key', { storage }));

      storage.set('test-key', JSON.stringify({ hello: 'world' }));

      await act(async () => {
        result.current[2]();
      });

      expect(result.current[0]).toEqual({ hello: 'world' });
    });

    it('should not write defaultValue to storage on refresh', async () => {
      const { result } = await renderHookSSR(() => useStorageState('test-key', { storage, defaultValue: 'fallback' }));

      await act(async () => {
        result.current[2]();
      });

      expect(result.current[0]).toBe('fallback');
      expect(storage.get('test-key')).toBeNull();
    });

    it('should work with custom serializer and deserializer', async () => {
      const serializer = (value: any) =>
        ['string', 'number', 'boolean'].includes(typeof value) ? value : JSON.stringify(value);
      const deserializer = (value: any) =>
        /^(\d+)|(true|false)|([^[].*)|([^{].*)$/.test(value) ? value : JSON.parse(value);

      const { result } = await renderHookSSR(() => useStorageState('test-key', { storage, serializer, deserializer }));

      await act(async () => {
        result.current[1]('hello');
      });

      expect(result.current[0]).toEqual('hello');
    });

    it('should decode unchanged stored data with the new deserializer after rerender', async () => {
      const key = 'test-key';
      const serializer = (value: { theme: string }) => value.theme;
      const deserializeOriginal = (value: string) => ({ theme: value });
      const deserializeRenamed = (value: string) => ({ theme: value === 'night' ? 'dark' : value });
      storage.set(key, 'night');

      const { result, rerender } = await renderHookSSR(
        ({ deserializer }) => useStorageState(key, { storage, serializer, deserializer }),
        { initialProps: { deserializer: deserializeOriginal } }
      );
      expect(result.current[0]).toEqual({ theme: 'night' });

      rerender({ deserializer: deserializeRenamed });
      expect(result.current[0]).toEqual({ theme: 'dark' });
      expect(storage.get(key)).toBe('night');

      const decodedValue = result.current[0];
      rerender({ deserializer: deserializeRenamed });
      expect(result.current[0]).toBe(decodedValue);
    });

    it('should persist new values with the new serializer after rerender', async () => {
      const key = 'test-key';
      const serializeOriginal = (value: string) => value;
      const serializeRenamed = (value: string) => (value === 'night' ? 'dark' : value);
      const deserializer = (value: string) => value;

      const { result, rerender } = await renderHookSSR(
        ({ serializer }) => useStorageState(key, { storage, serializer, deserializer }),
        { initialProps: { serializer: serializeOriginal } }
      );
      await act(async () => {
        result.current[1]('night');
      });
      expect(storage.get(key)).toBe('night');

      rerender({ serializer: serializeRenamed });
      await act(async () => {
        result.current[1]('night');
      });
      expect(storage.get(key)).toBe('dark');
      expect(result.current[0]).toBe('dark');
    });

    it('should throw error when value is not serializable', async () => {
      await expect(
        async () => await renderHookSSR(() => useStorageState('test-key', { storage, defaultValue: () => 'world' }))
      ).rejects.toThrow('Received a non-serializable value');

      await expect(
        async () =>
          await renderHookSSR(() => useStorageState('test-key', { storage, defaultValue: new (class Cls {})() }))
      ).rejects.toThrow('Received a non-serializable value');
    });
  };

  describe('MemoStorage', () => {
    const storage: MemoStorage = new MemoStorage();

    afterEach(() => {
      storage.clear();
    });

    // 공통 테스트 실행
    runCommonTests(storage);

    it('should persist value after rerender', async () => {
      const { result, rerender } = await renderHookSSR(() => useStorageState<string>('test-key', { storage }));

      await act(async () => {
        result.current[1]('memo value');
      });

      rerender();
      expect(result.current[0]).toBe('memo value');
    });
  });

  describe('SessionStorage', () => {
    beforeEach(() => {
      safeSessionStorage.clear();
    });

    // 공통 테스트 실행
    runCommonTests(safeSessionStorage);

    it('should persist value after rerender', async () => {
      const { result, rerender } = await renderHookSSR(() =>
        useStorageState<string>('test-key', { storage: safeSessionStorage })
      );

      await act(async () => {
        result.current[1]('session value');
      });

      rerender();
      expect(result.current[0]).toBe('session value');
    });

    it('should not sync between different tabs', async () => {
      const { result } = await renderHookSSR(() =>
        useStorageState<string>('test-key', { storage: safeSessionStorage })
      );

      await act(async () => {
        window.dispatchEvent(
          new StorageEvent('storage', {
            key: 'test-key',
            newValue: JSON.stringify('value from other tab'),
          })
        );
      });

      expect(result.current[0]).toBeUndefined();
    });
  });

  describe('LocalStorage', () => {
    beforeEach(() => {
      safeLocalStorage.clear();
    });

    runCommonTests(safeLocalStorage);

    it('should persist value after rerender', async () => {
      const { result, rerender } = await renderHookSSR(() =>
        useStorageState<string>('test-key', { storage: safeLocalStorage })
      );

      await act(async () => {
        result.current[1]('local value');
      });

      rerender();
      expect(result.current[0]).toBe('local value');
    });

    it('should sync between different tabs', async () => {
      const { result } = await renderHookSSR(() => useStorageState<string>('test-key', { storage: safeLocalStorage }));

      await act(async () => {
        localStorage.setItem('test-key', JSON.stringify('value from other tab'));
        window.dispatchEvent(
          new StorageEvent('storage', {
            key: 'test-key',
            newValue: JSON.stringify('value from other tab'),
          })
        );
      });

      expect(result.current[0]).toBe('value from other tab');
    });

    it.each(['default', undefined])('should reset to %s when another tab clears localStorage', async defaultValue => {
      localStorage.setItem('test-key', JSON.stringify('stored value'));
      const { result } = await renderHookSSR(() =>
        useStorageState<string>('test-key', { storage: safeLocalStorage, defaultValue })
      );
      expect(result.current[0]).toBe('stored value');

      await act(async () => {
        localStorage.clear();
        window.dispatchEvent(new StorageEvent('storage', { key: null, storageArea: localStorage }));
      });

      expect(result.current[0]).toBe(defaultValue);
    });

    it('should preserve localStorage state when sessionStorage is cleared', async () => {
      localStorage.setItem('test-key', JSON.stringify('stored value'));
      sessionStorage.setItem('test-key', JSON.stringify('session value'));
      const { result } = await renderHookSSR(() => useStorageState<string>('test-key', { storage: safeLocalStorage }));

      await act(async () => {
        sessionStorage.clear();
        window.dispatchEvent(new StorageEvent('storage', { key: null, storageArea: sessionStorage }));
      });

      expect(result.current[0]).toBe('stored value');
    });

    it('should reset to defaultValue when another tab removes the observed key', async () => {
      localStorage.setItem('test-key', JSON.stringify('stored value'));
      const { result } = await renderHookSSR(() =>
        useStorageState<string>('test-key', { storage: safeLocalStorage, defaultValue: 'default' })
      );

      await act(async () => {
        localStorage.removeItem('test-key');
        window.dispatchEvent(new StorageEvent('storage', { key: 'test-key', storageArea: localStorage }));
      });

      expect(result.current[0]).toBe('default');
    });

    it('should preserve the observed value when another tab removes an unrelated key', async () => {
      localStorage.setItem('test-key', JSON.stringify('stored value'));
      localStorage.setItem('other-key', JSON.stringify('other value'));
      const { result } = await renderHookSSR(() => useStorageState<string>('test-key', { storage: safeLocalStorage }));

      await act(async () => {
        localStorage.removeItem('other-key');
        window.dispatchEvent(new StorageEvent('storage', { key: 'other-key', storageArea: localStorage }));
      });

      expect(result.current[0]).toBe('stored value');
    });

    it('should return defaultValue when an error occurred while parsing data', async () => {
      const { result } = await renderHookSSR(() =>
        useStorageState<string>('test-key', { storage: safeLocalStorage, defaultValue: 'default' })
      );

      await act(async () => {
        localStorage.setItem('test-key', '{ "test": "hi" ');
        window.dispatchEvent(
          new StorageEvent('storage', {
            key: 'test-key',
            newValue: '{ "test": "hi" ',
          })
        );
      });

      expect(result.current[0]).toBe('default');
    });

    it('should remove value when set value to undefined', async () => {
      const { result } = await renderHookSSR(() => useStorageState<string>('test-key', { storage: safeLocalStorage }));

      await act(async () => {
        result.current[1]('value');
      });

      expect(result.current[0]).toBe('value');

      await act(async () => {
        result.current[1](undefined);
      });

      expect(result.current[0]).toBeUndefined();
    });
  });
});
