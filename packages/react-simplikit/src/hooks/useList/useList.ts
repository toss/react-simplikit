import { useMemo, useState } from 'react';

import { usePreservedCallback } from '../usePreservedCallback/index.ts';

type ListActions<T> = {
  push: (value: T) => void;
  insertAt: (index: number, value: T) => void;
  updateAt: (index: number, value: T) => void;
  removeAt: (index: number) => void;
  setAll: (values: readonly T[]) => void;
  reset: () => void;
};

type UseListReturn<T> = [ReadonlyArray<T>, ListActions<T>];

/**
 * @description
 * A React hook that manages an array as state.
 * Provides efficient state management and stable action functions.
 * Accepts mutable and readonly arrays for the initial value and `setAll`.
 *
 * @template T - The type of the values held in the list.
 *
 * @param {readonly T[]} [initialValue=[]] - Initial array value.
 *
 * @returns {UseListReturn<T>} A tuple containing the array state and actions to manipulate it.
 * - list `ReadonlyArray<T>` - The current array state;
 * - actions.push `(value: T) => void` - Appends a value to the end of the list;
 * - actions.insertAt `(index: number, value: T) => void` - Inserts a value at the specified index;
 * - actions.updateAt `(index: number, value: T) => void` - Updates the value at the specified index. A negative index counts back from the end. An index that is not an integer or is still below 0 after counting is ignored. Setting an index greater than the list length leaves empty slots in between;
 * - actions.removeAt `(index: number) => void` - Removes the value at the specified index. A negative index counts back from the end. An index that is not an integer or is outside the list is ignored;
 * - actions.setAll `(values: readonly T[]) => void` - Replaces the entire list with a new array;
 * - actions.reset `() => void` - Resets the list to its initial state;
 *
 * @example
 * ```tsx
 * const [list, actions] = useList(['apple', 'banana']);
 *
 * // Add an item
 * actions.push('cherry');
 *
 * // Insert at index
 * actions.insertAt(1, 'grape');
 *
 * // Update at index
 * actions.updateAt(0, 'orange');
 *
 * // Remove at index
 * actions.removeAt(2);
 *
 * // Replace all
 * actions.setAll(['kiwi', 'mango']);
 *
 * // Reset to initial state
 * actions.reset();
 * ```
 */
export function useList<T>(initialValue: readonly T[] = []): UseListReturn<T> {
  const [list, setList] = useState<readonly T[]>(initialValue);

  const push = usePreservedCallback({
    callback: (value: T) => {
      setList(prev => [...prev, value]);
    },
  });

  const insertAt = usePreservedCallback({
    callback: (index: number, value: T) => {
      setList(prev => {
        const next = [...prev];
        next.splice(index, 0, value);
        return next;
      });
    },
  });

  const updateAt = usePreservedCallback({
    callback: (index: number, value: T) => {
      setList(prev => {
        const target = index < 0 ? prev.length + index : index;
        if (!Number.isInteger(target) || target < 0) {
          return prev;
        }
        const next = [...prev];
        next[target] = value;
        return next;
      });
    },
  });

  const removeAt = usePreservedCallback({
    callback: (index: number) => {
      setList(prev => {
        const target = index < 0 ? prev.length + index : index;
        if (!Number.isInteger(target) || target < 0 || target >= prev.length) {
          return prev;
        }
        const next = [...prev];
        next.splice(target, 1);
        return next;
      });
    },
  });

  const setAll = usePreservedCallback({
    callback: (values: readonly T[]) => {
      setList(values);
    },
  });

  const reset = usePreservedCallback({
    callback: () => {
      setList(initialValue);
    },
  });

  const actions = useMemo<ListActions<T>>(
    () => ({ push, insertAt, updateAt, removeAt, setAll, reset }),
    [push, insertAt, updateAt, removeAt, setAll, reset]
  );

  return [list, actions];
}
