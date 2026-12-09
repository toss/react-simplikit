---
name: library-api-design
description: React library public API design principles. Use when designing hooks, components, or utility APIs.
allowed-tools: Read, Glob, Grep
---

# Library API Design Guide

## Core Principles

1. **Simplicity first** (Simple > Clever)
2. **Maintain consistency**
3. **Tree-shaking friendly**
4. **Maximize TypeScript inference**
5. **Ensure SSR safety**

## Core Patterns

### Hook Return Values

```typescript
// Single value
function useDebouncedValue<T>(value: T, options: { debounceMs: number }): T;

// Tuple (state + one action)
function useToggle(init = false): [boolean, () => void];

// Tuple with an actions object (state + two or more actions)
function useBooleanState(
  init = false
): [boolean, { setTrue; setFalse; toggle }];

// Object (results that are not state + actions, or a shape expected to grow)
function useKeyboardHeight(): { keyboardHeight };
```

### Parameters

A value, or a callback with its deps, is positional. Everything else goes in a trailing options object.

```typescript
// A value: the value first, everything else in a trailing options object
function useDebouncedValue<T>(
  value: T,
  options: { debounceMs: number; leading?: boolean }
): T;

// Only a callback: one options object
function useInterval(options: { onTick: () => void; delayMs: number }): void;

// A callback and deps: (callback, deps), like useEffect, everything else in a trailing options object
function useAsyncEffect(
  effect: () => Promise<void>,
  deps?: DependencyList
): void;
function useConditionalEffect<T extends DependencyList>(
  effect: EffectCallback,
  deps: T,
  options: { condition: (prevDeps: T | undefined, currentDeps: T) => boolean }
): void;
```

### SSR Safety

```typescript
// ✅ SSR-safe
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(query).matches;
  });
}
```

### Export

```typescript
// ✅ Named exports only
export { useDebounce } from './useDebounce';

// ❌ Default export
export default useDebounce;
```

## References

- [details.md](references/details.md) - Component design, advanced patterns
