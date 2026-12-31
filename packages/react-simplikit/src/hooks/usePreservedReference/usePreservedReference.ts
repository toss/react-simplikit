/* eslint-disable react-hooks/refs -- Preserving a reference across renders means comparing
   the incoming value against the stored one during render; that is the hook's entire
   contract. Scoped to the file because every ref access in it is part of that contract.
   The matching `'use no memo'` directive below keeps React Compiler off this hook, but does
   not silence this rule. Narrow this to line-level suppressions if anything that is not part
   of the reference-preserving contract is ever added to this file. */
import { useMemo, useRef } from 'react';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type NotNullishValue = {};

/**
 * @description
 * `usePreservedReference` is a React hook that keeps the previous reference of a value
 * while the new value is considered equal to it.
 *
 * @template {NotNullishValue} T - The type of target to be referenced.
 *
 * @param {T} value - The value to maintain the reference for. It returns a new reference
 *   if the state value changes after comparison.
 * @param {Object} [options] - The options object.
 * @param {(a: T, b: T) => boolean} [options.equalityFn] - An optional function to determine
 *   if two values are equal. By default, it uses `JSON.stringify` for comparison.
 *   `JSON.stringify` does not detect changes in functions, `Map` or `Set`, so pass your own
 *   function for values that contain them.
 *
 * @returns {T} Returns the same reference if the value is considered equal to the previous one,
 *   otherwise returns a new reference.
 *
 * @example
 * import { usePreservedReference } from 'react-simplikit';
 * import { useState } from 'react';
 *
 * function ExampleComponent() {
 *   const [state, setState] = useState({ key: 'value' });
 *
 *   const preservedState = usePreservedReference(state);
 *
 *   return <div>{preservedState.key}</div>;
 * }
 *
 * @example
 * import { usePreservedReference } from 'react-simplikit';
 * import { useState } from 'react';
 *
 * function ExampleComponent() {
 *   const [state, setState] = useState({ key: 'value' });
 *
 *   const preservedState = usePreservedReference(state, { equalityFn: (a, b) => a.key === b.key });
 *
 *   return <div>{preservedState.key}</div>;
 * }
 */
export function usePreservedReference<T extends NotNullishValue>(
  value: T,
  { equalityFn = areDeeplyEqual }: { equalityFn?: (a: T, b: T) => boolean } = {}
): T {
  // Without `'use no memo'`, React Compiler throws when `panicThreshold` is not `'none'`
  // because this hook intentionally reads and updates refs during render, inside `useMemo`.
  'use no memo';

  const ref = useRef(value);

  return useMemo(() => {
    if (!equalityFn(ref.current, value)) {
      ref.current = value;
    }
    return ref.current;
  }, [equalityFn, value]);
}

function areDeeplyEqual<T extends NotNullishValue>(x: T, y: T) {
  return JSON.stringify(x) === JSON.stringify(y);
}
