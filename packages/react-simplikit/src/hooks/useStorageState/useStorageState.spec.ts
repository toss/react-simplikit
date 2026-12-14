import { createElement, useEffect } from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';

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

    it('should return a defaultValue that is first passed after mount', async () => {
      const { result, rerender } = await renderHookSSR(
        ({ defaultValue }: { defaultValue?: string }) => useStorageState<string>('test-key', { defaultValue, storage }),
        { initialProps: {} as { defaultValue?: string } }
      );
      expect(result.current[0]).toBeUndefined();

      rerender({ defaultValue: 'later' });
      expect(result.current[0]).toBe('later');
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
        result.current[1].setValue('new value');
      });
      expect(result.current[0]).toBe('new value');
    });

    it('should update value using function', async () => {
      const { result } = await renderHookSSR(() => useStorageState<number>('test-key', { defaultValue: 0, storage }));
      await act(async () => {
        result.current[1].setValue(prev => prev + 1);
      });
      expect(result.current[0]).toBe(1);
    });

    it('should keep the actions object stable across renders', async () => {
      const { result } = await renderHookSSR(() => useStorageState<string>('test-key', { storage }));
      const [, actions] = result.current;
      await act(async () => {
        actions.setValue('new value');
      });
      expect(result.current[0]).toBe('new value');
      expect(result.current[1]).toBe(actions);
    });

    it('should sync between multiple hooks with same key', async () => {
      const { result: result1 } = await renderHookSSR(() => useStorageState<string>('test-key', { storage }));
      const { result: result2 } = await renderHookSSR(() => useStorageState<string>('test-key', { storage }));

      await act(async () => {
        result1.current[1].setValue('updated value');
      });

      expect(result2.current[0]).toBe('updated value');
    });

    it('should refresh storage state', async () => {
      const { result } = await renderHookSSR(() => useStorageState('test-key', { storage }));

      storage.set('test-key', JSON.stringify({ hello: 'world' }));

      await act(async () => {
        result.current[1].refresh();
      });

      expect(result.current[0]).toEqual({ hello: 'world' });
    });

    it('should work with custom serializer and deserializer', async () => {
      const serializer = (value: any) =>
        ['string', 'number', 'boolean'].includes(typeof value) ? value : JSON.stringify(value);
      const deserializer = (value: any) =>
        /^(\d+)|(true|false)|([^[].*)|([^{].*)$/.test(value) ? value : JSON.parse(value);

      const { result } = await renderHookSSR(() => useStorageState('test-key', { storage, serializer, deserializer }));

      await act(async () => {
        result.current[1].setValue('hello');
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

      const [decodedValue, actions] = result.current;
      rerender({ deserializer: deserializeRenamed });
      expect(result.current[0]).toBe(decodedValue);
      expect(result.current[1]).toBe(actions);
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
        result.current[1].setValue('night');
      });
      expect(storage.get(key)).toBe('night');

      rerender({ serializer: serializeRenamed });
      await act(async () => {
        result.current[1].setValue('night');
      });
      expect(storage.get(key)).toBe('dark');
      expect(result.current[0]).toBe('dark');
    });

    it('should throw error when value is not serializable', async () => {
      await expect(
        async () => await renderHookSSR(() => useStorageState('test-key', { storage, defaultValue: () => 'world' }))
      ).rejects.toThrow('defaultValue is not JSON-serializable');

      await expect(
        async () =>
          await renderHookSSR(() => useStorageState('test-key', { storage, defaultValue: new (class Cls {})() }))
      ).rejects.toThrow('defaultValue is not JSON-serializable');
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
        result.current[1].setValue('memo value');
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
        result.current[1].setValue('session value');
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
        result.current[1].setValue('local value');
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
        result.current[1].setValue('value');
      });

      expect(result.current[0]).toBe('value');

      await act(async () => {
        result.current[1].setValue(undefined);
      });

      expect(result.current[0]).toBeUndefined();
    });
  });

  describe('when the value is stored as JSON', () => {
    const storage = new MemoStorage();

    afterEach(() => {
      storage.clear();
    });

    it('should throw with the path when a nested Date is set', async () => {
      const { result } = await renderHookSSR(() =>
        useStorageState<{ list: Array<{ at: Date | string }> }>('test-key', {
          storage,
          defaultValue: { list: [{ at: 'now' }] },
        })
      );

      expect(() => act(() => result.current[1].setValue({ list: [{ at: 'now' }, { at: new Date() }] }))).toThrow(
        'value.list[1].at is not JSON-serializable'
      );
      expect(storage.get('test-key')).toBeNull();
    });

    it('should throw when a nested function is set through an updater', async () => {
      const { result } = await renderHookSSR(() =>
        useStorageState<Record<string, unknown>>('test-key', { storage, defaultValue: {} })
      );

      expect(() => act(() => result.current[1].setValue(prev => ({ ...prev, onClick: () => {} })))).toThrow(
        'value.onClick is not JSON-serializable'
      );
    });

    it('should throw for NaN and for undefined inside an array', async () => {
      const { result } = await renderHookSSR(() => useStorageState<unknown>('test-key', { storage }));

      expect(() => act(() => result.current[1].setValue({ ratio: NaN }))).toThrow(
        'value.ratio is not JSON-serializable'
      );
      expect(() => act(() => result.current[1].setValue([1, undefined]))).toThrow('value[1] is not JSON-serializable');
    });

    it('should drop an undefined property like JSON.stringify does', async () => {
      const { result } = await renderHookSSR(() =>
        useStorageState<{ nickname: string | undefined; age: number }>('test-key', {
          storage,
          defaultValue: { nickname: undefined, age: 1 },
        })
      );

      await act(async () => {
        result.current[1].setValue({ nickname: undefined, age: 2 });
      });

      expect(storage.get('test-key')).toBe('{"age":2}');
    });

    it('should check defaultValue on mount even when storage already holds a value', async () => {
      storage.set('test-key', JSON.stringify({ at: '2026-01-01' }));

      await expect(
        async () =>
          await renderHookSSR(() => useStorageState('test-key', { storage, defaultValue: { at: new Date(0) } }))
      ).rejects.toThrow('defaultValue.at is not JSON-serializable');
    });

    it('should not write defaultValue to storage on refresh', async () => {
      const { result } = await renderHookSSR(() => useStorageState('test-key', { storage, defaultValue: { a: 1 } }));

      await act(async () => {
        result.current[1].refresh();
      });

      expect(storage.get('test-key')).toBeNull();
      expect(result.current[0]).toEqual({ a: 1 });
    });
  });

  describe('when serializer and deserializer are passed', () => {
    const storage = new MemoStorage();

    afterEach(() => {
      storage.clear();
    });

    it('should store a Date default and updates without the JSON check', async () => {
      const { result } = await renderHookSSR(() =>
        useStorageState('test-key', {
          storage,
          defaultValue: new Date(0),
          serializer: date => date.toISOString(),
          deserializer: text => new Date(text),
        })
      );

      expect(result.current[0]).toEqual(new Date(0));

      await act(async () => {
        result.current[1].setValue(new Date(1000));
      });

      expect(storage.get('test-key')).toBe('1970-01-01T00:00:01.000Z');
      expect(result.current[0]).toEqual(new Date(1000));
    });

    it('should keep an inline defaultValue that JSON cannot serialize across renders', async () => {
      const { result, rerender } = await renderHookSSR(() =>
        useStorageState('test-key', {
          storage,
          defaultValue: { id: 1n },
          serializer: value => String(value.id),
          deserializer: text => ({ id: BigInt(text) }),
        })
      );
      const first = result.current[0];

      rerender();
      expect(result.current[0]).toBe(first);
    });

    it('should compare an inline defaultValue with the serializer', async () => {
      const serializer = (map: Map<string, number>) => JSON.stringify([...map]);
      const deserializer = (text: string) => new Map<string, number>(JSON.parse(text));
      const { result, rerender } = await renderHookSSR(
        ({ count }: { count: number }) =>
          useStorageState('test-key', { storage, defaultValue: new Map([['count', count]]), serializer, deserializer }),
        { initialProps: { count: 0 } }
      );
      const first = result.current[0];

      rerender({ count: 0 });
      expect(result.current[0]).toBe(first);

      rerender({ count: 1 });
      expect(result.current[0]).toEqual(new Map([['count', 1]]));
    });

    it('should ignore a deserializer passed without a serializer', async () => {
      storage.set('test-key', JSON.stringify('stored'));
      const options = { storage, deserializer: () => 'custom' };

      // @ts-expect-error A lone deserializer would read a format the value was never written in.
      const { result } = await renderHookSSR(() => useStorageState('test-key', options));

      expect(result.current[0]).toBe('stored');
    });

    it('should write with the serializer from the latest render', async () => {
      const { result, rerender } = await renderHookSSR(
        ({ prefix }: { prefix: string }) =>
          useStorageState('test-key', {
            storage,
            defaultValue: 'a',
            serializer: value => `${prefix}:${value}`,
            deserializer: text => text.slice(text.indexOf(':') + 1),
          }),
        { initialProps: { prefix: 'v1' } }
      );

      rerender({ prefix: 'v2' });
      await act(async () => {
        result.current[1].setValue('b');
      });

      expect(storage.get('test-key')).toBe('v2:b');
    });

    it('should read with the deserializer from the latest render', async () => {
      const { result, rerender } = await renderHookSSR(
        ({ suffix }: { suffix: string }) =>
          useStorageState('test-key', {
            storage,
            defaultValue: 'a',
            serializer: value => value,
            deserializer: text => `${text}${suffix}`,
          }),
        { initialProps: { suffix: '' } }
      );

      rerender({ suffix: '!' });
      await act(async () => {
        result.current[1].setValue('b');
      });

      expect(result.current[0]).toBe('b!');
    });

    it('should read with the new deserializer when the key and deserializer change together', async () => {
      storage.set('a', 'A');
      storage.set('b', 'B');
      const { result, rerender } = await renderHookSSR(
        ({ key, tag }: { key: string; tag: string }) =>
          useStorageState(key, {
            storage,
            defaultValue: '',
            serializer: value => value,
            deserializer: text => `${tag}:${text}`,
          }),
        { initialProps: { key: 'a', tag: 'old' } }
      );

      rerender({ key: 'b', tag: 'new' });

      expect(result.current[0]).toBe('new:B');
    });

    it('should keep the actions object stable when the functions are passed inline', async () => {
      const { result, rerender } = await renderHookSSR(() =>
        useStorageState('test-key', {
          storage,
          defaultValue: 0,
          serializer: value => String(value),
          deserializer: text => Number(text),
        })
      );
      const [, actions] = result.current;

      rerender();

      expect(result.current[1]).toBe(actions);
    });

    it('should not run a stored function as an updater on refresh', async () => {
      const greet = vi.fn(() => 'hello');
      const { result } = await renderHookSSR(() =>
        useStorageState('test-key', {
          storage,
          defaultValue: greet,
          serializer: () => 'greet',
          deserializer: () => greet,
        })
      );

      await act(async () => {
        result.current[1].setValue(() => greet);
      });
      await act(async () => {
        result.current[1].refresh();
      });

      expect(greet).not.toHaveBeenCalled();
      expect(result.current[0]).toBe(greet);
      expect(storage.get('test-key')).toBe('greet');
    });

    it('should read with the new deserializer on refresh without writing the value back', async () => {
      storage.set('test-key', 'same');
      const { result, rerender } = await renderHookSSR(
        ({ tag }: { tag: string }) =>
          useStorageState('test-key', {
            storage,
            defaultValue: '',
            serializer: value => value,
            deserializer: text => `${tag}:${text}`,
          }),
        { initialProps: { tag: 'old' } }
      );

      rerender({ tag: 'new' });
      await act(async () => {
        result.current[1].refresh();
      });

      expect(result.current[0]).toBe('new:same');
      expect(storage.get('test-key')).toBe('same');
    });
  });

  describe('when a child effect calls setValue in the commit that changes the options', () => {
    const storage = new MemoStorage();

    afterEach(() => {
      storage.clear();
    });

    function Child({ value, setValue }: { value: string; setValue: (value: string) => void }) {
      useEffect(
        function forwardValue() {
          setValue(value);
        },
        [value, setValue]
      );
      return null;
    }

    it('should write to the new key', async () => {
      function Parent({ id }: { id: string }) {
        const [, { setValue }] = useStorageState<string>(`draft:${id}`, { storage });
        return createElement(Child, { value: id, setValue });
      }

      const { rerender } = render(createElement(Parent, { id: 'a' }));
      rerender(createElement(Parent, { id: 'b' }));

      expect(storage.get('draft:a')).toBe('"a"');
      expect(storage.get('draft:b')).toBe('"b"');
    });

    it('should write with the new serializer', async () => {
      function Parent({ version }: { version: string }) {
        const [, { setValue }] = useStorageState('test-key', {
          storage,
          defaultValue: '',
          serializer: value => `${version}:${value}`,
          deserializer: text => text.slice(text.indexOf(':') + 1),
        });
        return createElement(Child, { value: version, setValue });
      }

      const { rerender } = render(createElement(Parent, { version: 'v1' }));
      rerender(createElement(Parent, { version: 'v2' }));

      expect(storage.get('test-key')).toBe('v2:v2');
    });
  });

  describe('types', () => {
    type User = { name: string };
    // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- users declare stored shapes as interfaces too, and an interface has no implicit index signature
    interface Settings {
      theme: string;
    }

    it('should infer the state type from defaultValue and the generic', () => {
      function useTypeCheck() {
        const [count, { setValue: setCount }] = useStorageState('count', { defaultValue: 0 });
        expectTypeOf(count).toEqualTypeOf<number>();
        setCount(count + 1);
        setCount(prev => prev + 1);

        const [theme] = useStorageState('theme', { defaultValue: 'light' });
        expectTypeOf(theme).toEqualTypeOf<string>();

        const [mode, { setValue: setMode }] = useStorageState<'light' | 'dark'>('mode', { defaultValue: 'light' });
        expectTypeOf(mode).toEqualTypeOf<'light' | 'dark'>();
        // @ts-expect-error 'blue' is not one of the declared modes.
        setMode('blue');

        const [token] = useStorageState<string>('token');
        expectTypeOf(token).toEqualTypeOf<string | undefined>();
      }

      expectTypeOf(useTypeCheck).toBeFunction();
    });

    it('should keep null, interfaces and records in the state type', () => {
      function useTypeCheck() {
        const [user] = useStorageState<User | null>('user', { defaultValue: null });
        expectTypeOf(user).toEqualTypeOf<User | null>();

        const [settings] = useStorageState<Settings>('settings', { defaultValue: { theme: 'light' } });
        expectTypeOf(settings).toEqualTypeOf<Settings>();

        const [record] = useStorageState<Record<string, unknown>>('record', { defaultValue: { a: 1 } });
        expectTypeOf(record).toEqualTypeOf<Record<string, unknown>>();
      }

      expectTypeOf(useTypeCheck).toBeFunction();
    });

    it('should type serializer and deserializer from defaultValue', () => {
      function useTypeCheck() {
        const [date] = useStorageState('date', {
          defaultValue: new Date(0),
          serializer: value => value.toISOString(),
          deserializer: text => new Date(text),
        });
        expectTypeOf(date).toEqualTypeOf<Date>();

        const [maybeDate] = useStorageState<Date>('maybe-date', {
          serializer: value => value.toISOString(),
          deserializer: text => new Date(text),
        });
        expectTypeOf(maybeDate).toEqualTypeOf<Date | undefined>();

        // @ts-expect-error A serializer needs a matching deserializer.
        useStorageState('half', { defaultValue: 0, serializer: value => String(value) });
      }

      expectTypeOf(useTypeCheck).toBeFunction();
    });

    it('should accept a generic value from a wrapping hook', () => {
      function useWrapped<T>(key: string, defaultValue: T) {
        const [value, { setValue }] = useStorageState(key, { defaultValue });
        setValue(value);
        return value;
      }

      expectTypeOf(useWrapped<number>).returns.toEqualTypeOf<number>();
    });
  });
});
