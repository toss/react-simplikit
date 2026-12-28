import { act } from '@testing-library/react';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useList } from './useList.ts';

describe('useList', () => {
  it('is safe on server side rendering', () => {
    const result = renderHookSSR.serverOnly(() => useList(['a', 'b']));

    expect(result.current[0]).toEqual(['a', 'b']);
  });

  it('should initialize with an array', async () => {
    const { result } = await renderHookSSR(() => useList(['a', 'b']));

    expect(result.current[0]).toEqual(['a', 'b']);
  });

  it('should preserve element types inferred from a readonly tuple', () => {
    const initialState = ['a', 'b'] as const;
    const result = renderHookSSR.serverOnly(() => useList(initialState));

    expect(result.current[0]).toEqual(['a', 'b']);
    expectTypeOf(result.current[0]).toEqualTypeOf<ReadonlyArray<'a' | 'b'>>();
  });

  it('should initialize with an empty array when no arguments provided', async () => {
    const { result } = await renderHookSSR(() => useList());

    expect(result.current[0]).toEqual([]);
  });

  it('should update and reset a list initialized with a readonly array', async () => {
    const initialState = Object.freeze(['a', 'b']);
    const { result, rerender } = await renderHookSSR(() => useList(initialState));

    expectTypeOf(result.current[0]).toEqualTypeOf<ReadonlyArray<string>>();
    expectTypeOf(result.current[1].push).parameter(0).toEqualTypeOf<string>();

    await act(async () => {
      result.current[1].push('c');
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b', 'c']);
    expect(initialState).toEqual(['a', 'b']);

    await act(async () => {
      result.current[1].reset();
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b']);
  });

  it('should push a value to the end of the list', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a']));
    const [, actions] = result.current;

    await act(async () => {
      actions.push('b');
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b']);
  });

  it('should insert a value at the specified index', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.insertAt(1, 'b');
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b', 'c']);
  });

  it('should insert at the beginning when index is 0', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.insertAt(0, 'a');
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b', 'c']);
  });

  it('should update a value at the specified index', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.updateAt(1, 'x');
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'x', 'c']);
  });

  it.each([
    { index: -1, expected: ['a', 'b', 'x'] },
    { index: -3, expected: ['x', 'b', 'c'] },
  ])('should count a negative index ($index) from the end in updateAt', async ({ index, expected }) => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.updateAt(index, 'x');
      rerender();
    });

    expect(result.current[0]).toEqual(expected);
  });

  it.each([-4, 1.5, -1.5, NaN, Infinity, -Infinity])(
    'should leave the list unchanged when updateAt gets the index %s',
    async index => {
      const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
      const [initialList, actions] = result.current;

      await act(async () => {
        actions.updateAt(index, 'x');
        rerender();
      });

      expect(result.current[0]).toBe(initialList);

      await act(async () => {
        actions.push('d');
        rerender();
      });

      expect(result.current[0]).toEqual(['a', 'b', 'c', 'd']);
    }
  );

  it('should leave an empty list unchanged when updateAt gets a negative index', async () => {
    const { result, rerender } = await renderHookSSR(() => useList<string>([]));
    const [initialList, actions] = result.current;

    await act(async () => {
      actions.updateAt(-1, 'x');
      rerender();
    });

    expect(result.current[0]).toBe(initialList);
  });

  it('should assign past the end in updateAt like a plain array', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.updateAt(3, 'x');
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b', 'c', 'x']);

    await act(async () => {
      actions.updateAt(5, 'y');
      rerender();
    });

    expect(result.current[0]).toHaveLength(6);
    expect(4 in result.current[0]).toBe(false);
    expect(result.current[0][5]).toBe('y');
  });

  it('should remove a value at the specified index', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.removeAt(1);
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'c']);
  });

  it('should remove the first item', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.removeAt(0);
      rerender();
    });

    expect(result.current[0]).toEqual(['b', 'c']);
  });

  it('should remove the last item', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.removeAt(2);
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b']);
  });

  it.each([
    { index: -1, expected: ['a', 'b'] },
    { index: -3, expected: ['b', 'c'] },
  ])('should count a negative index ($index) from the end in removeAt', async ({ index, expected }) => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
    const [, actions] = result.current;

    await act(async () => {
      actions.removeAt(index);
      rerender();
    });

    expect(result.current[0]).toEqual(expected);
  });

  it.each([-4, 3, 1.5, -1.5, NaN, Infinity, -Infinity])(
    'should leave the list unchanged when removeAt gets the index %s',
    async index => {
      const { result, rerender } = await renderHookSSR(() => useList(['a', 'b', 'c']));
      const [initialList, actions] = result.current;

      await act(async () => {
        actions.removeAt(index);
        rerender();
      });

      expect(result.current[0]).toBe(initialList);
    }
  );

  it('should replace all values with setAll', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b']));
    const [, actions] = result.current;

    await act(async () => {
      actions.setAll(['x', 'y', 'z']);
      rerender();
    });

    expect(result.current[0]).toEqual(['x', 'y', 'z']);
  });

  it('should accept readonly arrays and returned lists in setAll', async () => {
    const replacement = Object.freeze(['x', 'y']);
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b']));
    const [originalList, actions] = result.current;

    expectTypeOf(actions.setAll).parameter(0).toEqualTypeOf<readonly string[]>();

    await act(async () => {
      actions.setAll(replacement);
      rerender();
    });

    expect(result.current[0]).toEqual(['x', 'y']);

    await act(async () => {
      actions.push('z');
      rerender();
    });

    expect(result.current[0]).toEqual(['x', 'y', 'z']);
    expect(replacement).toEqual(['x', 'y']);

    await act(async () => {
      actions.setAll(originalList);
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b']);
  });

  it('should reset the list to its initial state', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a', 'b']));
    const [, actions] = result.current;

    await act(async () => {
      actions.push('c');
      actions.removeAt(0);
      rerender();
    });

    expect(result.current[0]).not.toEqual(['a', 'b']);

    await act(async () => {
      actions.reset();
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b']);
  });

  it('should reset to empty array when initialized with empty array', async () => {
    const { result, rerender } = await renderHookSSR(() => useList<string>());
    const [, actions] = result.current;

    await act(async () => {
      actions.push('a');
      actions.push('b');
      rerender();
    });

    expect(result.current[0]).toEqual(['a', 'b']);

    await act(async () => {
      actions.reset();
      rerender();
    });

    expect(result.current[0]).toEqual([]);
  });

  it('should create a new array reference when values change', async () => {
    const { result, rerender } = await renderHookSSR(() => useList(['a']));
    const [originalRef] = result.current;

    await act(async () => {
      result.current[1].push('b');
      rerender();
    });

    expect(originalRef).not.toBe(result.current[0]);
  });

  it('should maintain stable actions reference after list changes', async () => {
    const { result, rerender } = await renderHookSSR(() => useList<string>());
    const [, originalActions] = result.current;

    expect(result.current[1]).toBe(originalActions);

    await act(async () => {
      originalActions.push('a');
      rerender();
    });

    expect(result.current[1]).toBe(originalActions);
  });

  it('should accept values that JSON cannot serialize', async () => {
    const circular: { self?: unknown } = {};
    circular.self = circular;

    const { result } = await renderHookSSR(() => useList<unknown>([1n, circular]));

    expect(result.current[0]).toEqual([1n, circular]);
  });

  it('should reset to the latest initial state', async () => {
    const { result, rerender } = await renderHookSSR(({ initialState }) => useList(initialState), {
      initialProps: { initialState: [1] },
    });

    rerender({ initialState: [2] });

    await act(async () => {
      result.current[1].reset();
    });

    expect(result.current[0]).toEqual([2]);
  });
});
