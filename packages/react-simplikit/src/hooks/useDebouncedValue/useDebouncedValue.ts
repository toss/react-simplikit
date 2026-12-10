import { useEffect, useRef, useState } from 'react';

import { useDebounce } from '../_internal/useDebounce/useDebounce.ts';

type DebounceOptions = {
  leading?: boolean;
  trailing?: boolean;
};

/**
 * @description
 * `useDebouncedValue` is a React hook that returns a debounced copy of the given value.
 * The caller keeps owning the state; the hook only delays how quickly the returned value follows it.
 * The returned value updates `debounceMs` milliseconds after the last change, which is useful for
 * deriving a search query or a validation input from fast-changing state.
 *
 * Pending updates are cancelled when the component unmounts. The example displays the
 * delayed query without requiring a search service or an additional component.
 *
 * On the first render and on the server the value is returned as is. A change is never scheduled
 * on mount, so with `leading: true` the first change after mount is applied immediately.
 * If both `leading` and `trailing` are `false`, the returned value never updates.
 *
 * The value is compared by reference. Passing a new object or array on every render keeps
 * the returned value updating every `debounceMs` milliseconds; stabilize the reference first, for
 * example with `usePreservedReference`.
 *
 * @template T - The type of the value.
 * @param {T} value - The value to debounce.
 * @param {Object} options - Configuration options for debounce behavior.
 * @param {number} options.debounceMs - The number of milliseconds to wait after the last change before updating.
 * @param {boolean} [options.leading=false] - If `true`, the first change after an idle period is applied immediately.
 * @param {boolean} [options.trailing=true] - If `true`, the last change is applied after `debounceMs` milliseconds.
 *
 * @returns {T} The debounced value.
 *
 * @example
 * import { useDebouncedValue } from 'react-simplikit';
 * import { useState } from 'react';
 *
 * function SearchInput() {
 *   const [query, setQuery] = useState('');
 *   const debouncedQuery = useDebouncedValue(query, { debounceMs: 300 });
 *
 *   return (
 *     <>
 *       <label>
 *         Search
 *         <input value={query} onChange={e => setQuery(e.target.value)} />
 *       </label>
 *       <output aria-live="polite">{debouncedQuery}</output>
 *     </>
 *   );
 * }
 */
export function useDebouncedValue<T>(
  value: T,
  { debounceMs, leading = false, trailing = true }: DebounceOptions & { debounceMs: number }
): T {
  const [debouncedValue, setDebouncedValue] = useState(() => value);
  const debounced = useDebounce((next: T) => setDebouncedValue(() => next), debounceMs, { leading, trailing });
  const lastForwardedRef = useRef(value);

  useEffect(
    function forwardChangedValue() {
      const unchanged = Object.is(lastForwardedRef.current, value);
      const settled = Object.is(value, debouncedValue);
      if (unchanged && settled) {
        return;
      }

      lastForwardedRef.current = value;
      debounced(value);
    },
    [value, debouncedValue, debounced]
  );

  return debouncedValue;
}
