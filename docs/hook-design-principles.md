# React Hook Design Principles

> Status: Draft (pending discussion)
> Korean version: [ko/hook-design-principles.md](./ko/hook-design-principles.md)

---

## 1. Requirements

### Background

Hook design philosophy accumulated from operating react-simplikit is defined as **a single set of shared principles**, applied both when reviewing a hook and when writing one.

### Two Directions of Principles

| Direction                         | Source                                | Scope                                                       |
| --------------------------------- | ------------------------------------- | ----------------------------------------------------------- |
| **Coding Principles** (Section 2) | CLAUDE.md, AGENTS.md, internal skills | Return values, TypeScript, performance, documentation       |
| **Usage Patterns** (Section 3)    | React official docs (react.dev)       | State design, effect usage, memoization, custom hook design |

### Core Requirements

| #   | Requirement                          | Detail                                                                 |
| --- | ------------------------------------ | ---------------------------------------------------------------------- |
| R1  | Shared principles for review/writing | Both skills reference the same principles                              |
| R2  | Why-first                            | Not just rules (What), but philosophy (Why) with narrative explanation |
| R3  | Opinionated transparency             | Clearly mark 🟢 Best Practice vs 🟡 Opinionated                        |
| R4  | Project-agnostic                     | No react-simplikit paths/commands/utils — universal principles only    |
| R5  | Cross-tool                           | Claude Code plugin + Codex (AGENTS.md) + Cursor (.cursorrules)         |

### Open Questions

| #   | Question                                                       | Options                                           |
| --- | -------------------------------------------------------------- | ------------------------------------------------- |
| Q1  | Include C14 (Named useEffect)?                                 | A) Include as "Recommended" B) Exclude            |
| Q2  | Recommend C2 (SSR-Safe) for non-SSR projects?                  | A) Always B) SSR projects only                    |
| Q3  | Require @example in C9 (JSDoc)?                                | A) All 4 tags required B) @example is recommended |
| Q4  | Any additional principles?                                     | —                                                 |
| Q5  | Finalize principles first, or go straight to plugin structure? | A) Principles first B) Plugin directly            |
| Q6  | Plugin distribution channel                                    | A) git-subdir B) npm C) TBD                       |

---

## 2. Hook Coding Principles (Direction 1)

Coding style principles extracted from CLAUDE.md + AGENTS.md + internal skills.

### 🟢 Best Practice (11) + 🟡 Opinionated (3: C1, C7, C14)

> C1 and C7 are marked 🟡 inline because they are project conventions rather than React-wide best practices. C14 is listed in its own 🟡 section below.

#### C1. Return Value Shape 🟡

The shape follows what the hook returns. A single value comes back as is, state with its actions comes back as a tuple, and anything else comes back as an object.

| The hook returns                   | Shape                                             |
| ---------------------------------- | ------------------------------------------------- |
| A single value                     | The value itself                                  |
| State and one action               | A tuple, `[state, action]`                        |
| State and two or more actions      | A tuple, `[state, actions]`, actions in an object |
| Anything else, or a growing result | An object                                         |

> Note: The tuple follows React's `useState`, so callers name the state and the action themselves. Putting two or more actions in one object, and returning other results as objects so a field can be added without a breaking change, is a **project convention**.
> 📖 [react.dev — Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)

```ts
// ✅ A single value
function useDebouncedValue<T>(value: T, options: { debounceMs: number }): T;

// ✅ State and one action
function useToggle(initialValue?: boolean): [boolean, () => void];

// ✅ State and two or more actions
function useBooleanState(
  initialValue?: boolean
): [boolean, { setTrue: () => void; setFalse: () => void; toggle: () => void }];

// ✅ Anything else: an object that can grow
function useKeyboardHeight(): { keyboardHeight: number };

// ❌ A single value wrapped in an object
function useDebouncedValue<T>(
  value: T,
  options: { debounceMs: number }
): { value: T };
```

#### C2. SSR-Safe Initialization

`useState(FIXED_VALUE)` + `useEffect(sync)`. Never initialize state with browser APIs. Server has no `window` — crashes or hydration mismatch.

> 📖 [react.dev — hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot)

```ts
// ✅ SSR safe
const [width, setWidth] = useState(0);
useEffect(function syncWidth() {
  setWidth(window.innerWidth);
}, []);

// ❌ SSR crash
const [width, setWidth] = useState(window.innerWidth);

// ⚠️ Acceptable in client-only apps
const [width, setWidth] = useState(() => {
  if (typeof window === 'undefined') return 0;
  return window.innerWidth;
});
```

#### C3. useEffect Cleanup When Subscribing

Return cleanup when your effect sets up subscriptions, listeners, timers, or ongoing connections. React docs: cleanup is _optional_, not required for every effect — but mandatory when synchronizing with external systems.

> 📖 [react.dev — useEffect](https://react.dev/reference/react/useEffect) > _"Your setup function may also optionally return a cleanup function."_

```ts
// Event listeners
useEffect(function subscribe() {
  window.addEventListener('resize', handler);
  return () => window.removeEventListener('resize', handler);
}, []);

// AbortController (async)
useEffect(
  function fetchData() {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal }).then(/* ... */);
    return () => controller.abort();
  },
  [url]
);

// Timers
useEffect(function tick() {
  const id = setInterval(callback, 1000);
  return () => clearInterval(id);
}, []);
```

#### C4. No `any` in Implementation

Use generics `<T>`. `any` propagates and defeats the type system, so lint rejects it in implementation code. The only exception is the parameter list of a function the caller passes in: `unknown[]` would reject annotated callbacks, because function parameters are compared contravariantly. Use the shared `CallerTypedArgs` type from `_internal/types.ts` there instead of writing `any`.

```ts
// ✅ Generic
function useDebouncedValue<T>(value: T, options: { debounceMs: number }): T;

// ✅ Caller's function: its parameter types come from the caller's annotations
function useThrottle<F extends (...args: CallerTypedArgs) => unknown>(
  callback: F,
  wait: number
);

// ❌ `any` written directly anywhere outside `_internal/types.ts`, even with an eslint-disable comment
type AnyFunction = (...args: any[]) => unknown;
```

#### C5. Named Exports Only

Guarantees tree-shaking + unambiguous imports. No `export default`.

#### C6. Strict Boolean & Nullish Checks

No implicit `if (value)` — prevents silent bugs with `0`, `""`, `false`. Use `== null` for nullish checks (both null and undefined).

```ts
if (ref == null) { return; }              // ✅ null + undefined
const controlled = valueProp !== undefined; // ✅ when distinction needed
if (count) { ... }                         // ❌ fails when count = 0
```

#### C7. Parameter Shape 🟡

A value, or a callback with its deps, is a positional argument. Everything else goes in a trailing options object, so every option is named at the call site and a new option never breaks existing calls.

| The hook takes      | Shape                                                                              |
| ------------------- | ---------------------------------------------------------------------------------- |
| A value             | The value first, everything else in a trailing options object                      |
| Only a callback     | One options object                                                                 |
| A callback and deps | `(callback, deps)`, like `useEffect`, everything else in a trailing options object |

> Note: Positional values and `(callback, deps)` follow React's own hooks (`useState(initialValue)`, `useEffect(callback, deps)`). Putting every other argument in a named options object is a **project convention**.

```ts
// ✅ A value: the value first, options after it
function useDebouncedValue<T>(
  value: T,
  options: { debounceMs: number; leading?: boolean }
): T;

// ✅ Only a callback: one options object
function useInterval(options: { onTick: () => void; delayMs: number }): void;

// ✅ A callback and deps: like useEffect, options after them
function useAsyncEffect(
  effect: () => Promise<void>,
  deps?: DependencyList
): void;
function useConditionalEffect<T extends DependencyList>(
  effect: EffectCallback,
  deps: T,
  options: { condition: (prevDeps: T | undefined, currentDeps: T) => boolean }
): void;

// ❌ An unnamed second argument
function useDebouncedValue<T>(value: T, debounceMs: number): T;

// ❌ A positional callback next to an options object
function useInterval(onTick: () => void, options: { delayMs: number }): void;
```

#### C8. Guard Clauses (Early Return)

Early return over nested if-else. Filter failure conditions first, keep success logic flat.

```ts
// ✅
function process(value: string | null) {
  if (value == null) {
    return DEFAULT;
  }
  return transform(value);
}

// ❌
function process(value: string | null) {
  if (value != null) {
    return transform(value);
  } else {
    return DEFAULT;
  }
}
```

#### C9. JSDoc 4-Tag

All public APIs must have `@description` + `@param` + `@returns` + `@example`. Enables AI doc generation + IDE tooltips.

```ts
/**
 * @description Delays value updates until after a specified period of inactivity.
 * @param value - The value to debounce
 * @param options.debounceMs - Delay in milliseconds
 * @returns The debounced value
 * @example
 * const debouncedQuery = useDebouncedValue(query, { debounceMs: 300 });
 */
```

#### C10. Performance Patterns

Apply only to high-frequency events (30+/sec). Not needed for general hooks.

| Technique       | When to Apply                               |
| --------------- | ------------------------------------------- |
| Throttle (16ms) | scroll, resize, pointer, keyboard           |
| Deduplicate     | Skip setState when value unchanged          |
| startTransition | Non-urgent derived computations (React 18+) |

#### C11. Function Keyword for Declarations

Use `function` keyword for declarations. Arrows only for inline callbacks (map, filter).

```ts
function toggle(state: boolean) {
  return !state;
} // ✅ declaration
items.filter(item => item != null); // ✅ inline
const toggle = (state: boolean) => !state; // ❌ arrow for declaration
```

#### C12. Zero Runtime Dependencies

No external runtime dependencies in production code. Only `peerDependencies` allowed. Minimizes bundle size + prevents dependency conflicts.

#### C13. Avoid Direct External Dependencies

Inject external dependencies as parameters rather than importing directly inside hooks. Improves testability + replaceability.

```ts
// ✅ Dependency injection
function useFetch<T>(fetcher: (url: string) => Promise<T>, url: string) { ... }

// ❌ Direct import
function useFetch<T>(url: string) { const res = await axios.get(url); ... }
```

### 🟡 Opinionated (C14)

#### C14. Named useEffect Functions

`useEffect(function handleResize() {...})`. Shows "handleResize" instead of "anonymous" in error stacks. Trade-off: more verbose than arrows. Named cleanup is "Recommended" (not required).

### Excluded (Project-Specific Decisions)

| Item                                | Reason                     |
| ----------------------------------- | -------------------------- |
| Import extensions (.js/.ts)         | Build-tool dependent       |
| 100% test coverage                  | Project policy             |
| File structure / commit conventions | Not hook design philosophy |

---

## 3. Hook Usage Patterns (Direction 2)

> Separate document: [react-hook-usage-patterns.md](./react-hook-usage-patterns.md)

These 16 patterns are based on the official React docs (react.dev) and include source URLs and quotes (U1-U17, with U4 removed).

| Category     | Count            | Key Patterns                                                                     |
| ------------ | ---------------- | -------------------------------------------------------------------------------- |
| State Design | U1-U3, U5-U7 (6) | Derive don't sync, don't mirror props, useRef, discriminated unions, group state |
| Effect Usage | U8-U14           | Effects for sync only, no chains, key reset, async cleanup                       |
| Memoization  | U15-U16          | useMemo >= 1ms, useCallback + memo() only                                        |
| Hook Design  | U17              | No lifecycle wrappers, extract reusable stateful logic only                      |
