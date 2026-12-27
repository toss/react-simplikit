# Copilot Instructions for react-simplikit

Write React the way React is meant to be written. The [contributing guide](../docs/contributing.md) turns this into API rules, and [AGENTS.md](../AGENTS.md) holds the full project conventions.

## Quick Reference

- Monorepo: the library is `packages/react-simplikit`
- Architecture: `components → hooks → utils → _internal` (unidirectional, no circular imports)

## Code Style Rules

- Use `type` not `interface` for type aliases
- Named functions in useEffect: `useEffect(function handleResize() { ... }, [])`
- No default exports — named exports only
- No `any` in implementation (lint error) — for the parameters of a caller-supplied function, use `CallerTypedArgs` from `_internal/types.ts`
- Use `.ts`/`.tsx` extensions in source imports (tsdown rewrites them to `.mjs`/`.cjs`)
- No implicit boolean coercion: `if (value)` → `if (value != null)` (enforced by `strict-boolean-expressions`)
- Nullish checks: `== null` for both null and undefined, `!== undefined` only when distinction matters
- Zero runtime dependencies
- Always return cleanup in useEffect to remove listeners
- Prefer early returns (guard clauses) over nested if-else blocks
- Function declarations use `function` keyword, not arrow functions
- Short inline callbacks (map, filter args) are OK with arrow functions
