# CLAUDE.md

## Project Overview

React utility hooks/components library. Two published packages and an agent plugin:

- `react-simplikit` (`packages/react-simplikit`) — React hooks, components and utils
- `@react-simplikit/codemods` (`packages/codemods`) — bin-only CLI that runs upgrade codemods on consumer codebases (`mobile-to-root`, `v0-to-v1`). The rules below describe the library; the exceptions that apply to the CLI are called out where they differ
- `packages/plugin` — agent skills for Claude Code (the root `.claude-plugin/marketplace.json` points here), Codex and skills.sh. No `package.json`, so it is neither a workspace nor on npm. `yarn skill:gen` regenerates `skills/react-simplikit` from the public exports and `yarn test:skill` fails CI when the committed copy drifts; `skills/react-simplikit-codemod` is hand-written

## Development Quick Start

```bash
yarn build          # Build all packages (tsdown)
yarn test           # Lint + format check + typecheck
yarn test:spec      # Run tests (Vitest)
yarn test:coverage  # Run tests with the coverage threshold
yarn fix            # Auto-fix lint + format (ESLint + Prettier)
yarn typecheck      # Type check (tsc --noEmit) - alias: yarn run test:type
yarn changeset      # Create a changeset
yarn changeset status  # Check pending changesets
```

## Architecture Rules

Layer dependency is **unidirectional** — no upward or circular imports allowed:

```
components → hooks → utils → _internal
```

- Components may use hooks, utils, \_internal
- Hooks may use utils, \_internal
- Utils may use \_internal only
- \_internal has no internal dependencies

## File Structure Convention

Each hook/component/util lives in its own folder with co-located docs:

```
src/
├── hooks/
│   └── useHookName/
│       ├── index.ts               # Re-export
│       ├── useHookName.ts         # Implementation
│       ├── useHookName.test.ts    # Tests (`.spec.ts` in older folders)
│       ├── useHookName.ssr.test.ts # SSR safety tests
│       ├── useHookName.md         # English docs
│       └── ko/
│           └── useHookName.md     # Korean docs
├── utils/
│   └── utilName/
│       ├── index.ts
│       ├── utilName.ts
│       └── utilName.test.ts
└── index.ts                       # Public API exports (alphabetically sorted)
```

## Coding Standards

- **`type` over `interface`** — Always use `type` for type aliases
- **Named functions in useEffect** — Improves stack traces and readability
  ```ts
  useEffect(function handleResize() { ... }, []);  // ✅
  useEffect(() => { ... }, []);                     // ❌
  ```
- **Strict boolean checks** — Use explicit comparisons (`value !== undefined`, not `if (value)`)
- **Import extensions** — Use `.ts`/`.tsx` extensions in source imports (tsdown rewrites them to `.mjs`/`.cjs` in the output)
- **useEffect cleanup** — Always return cleanup to remove listeners/subscriptions
- **`"use client"` banner** — tsdown adds this to every emitted file for RSC compatibility
- **Named exports only** — No default exports. The one exception is a codemod transform in `packages/codemods/src/transforms/`, which jscodeshift loads through its default export
- **No `any` in implementation** — Full TypeScript strict mode, and lint rejects `any`. The only exception is `CallerTypedArgs` in `src/_internal/types.ts`, the parameter list of a function the caller passes in
- **Zero dependencies** — No runtime dependencies in `react-simplikit`. `@react-simplikit/codemods` is a dev-time CLI and declares `commander`, `execa`, `jscodeshift`, `prompts` and `semver` in `dependencies`

### SSR-Safe Coding Pattern

All hooks/utils accessing browser APIs must be SSR-safe:

```ts
// Pattern: Fixed initial value + useEffect sync
const [state, setState] = useState(FIXED_INITIAL_VALUE);
useEffect(function syncBrowserState() {
  if (isServer()) return;
  setState(getBrowserAPI());
}, []);
```

Never initialize state with browser API calls (causes hydration mismatch).

### Hook Argument Convention

- **A value**: the value first, everything else in a trailing options object, as in `useDebouncedValue(query, { debounceMs: 300 })`
- **Only a callback**: one options object, as in `useInterval({ onTick, delayMs: 1000 })`
- **A callback and deps**: `(callback, deps)`, like `useEffect`, everything else in a trailing options object, as in `useAsyncEffect(effect, [id])` and `useConditionalEffect(effect, [page], { condition })`

### Hook Return Value Convention

- **Single value**: `useDebouncedValue<T>(value, { debounceMs }): T`
- **Tuple** (state + one action): `useToggle(init): [boolean, () => void]`
- **Tuple with an actions object** (state + two or more actions): `useBooleanState(init): [boolean, { setTrue, setFalse, toggle }]`, `useList`, `useCounter`
- **Object** for results that are not state + actions, and whenever the shape is expected to grow: browser measurements such as `useKeyboardHeight(): { keyboardHeight }`

### Performance Patterns

- **Throttle** subscriptions at ~16ms (60fps) for viewport/keyboard events
- **Deduplicate** to skip updates when value hasn't changed
- **`startTransition`** for non-urgent state updates (React 18+)

## Testing

- **100% coverage mandatory** — Enforced by Vitest coverage threshold. The codemods package excludes `src/bin/*.ts`, because its e2e suite runs the built bin in a child process where v8 cannot attribute the lines back, and `constants.ts`, which holds no executable statements. An excluded file still needs its behaviour covered somewhere — the bin's `-v`, `-h` and exit codes are asserted by the e2e suite
- **SSR tests required** — All hooks accessing browser APIs must have `.ssr.test.ts`
- **Test file name**: `<name>.test.ts`; older folders still use `<name>.spec.ts` — keep whichever the folder has
- **SSR pattern**:
  ```ts
  import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';
  it('is safe on server side rendering', () => {
    const result = renderHookSSR.serverOnly(() => useHookName());
    expect(result.current).toBeDefined();
  });
  ```

## Documentation

- **Locales**: English source plus the locales registered in `.vitepress/locales.mts` (currently ko, ja, zh-Hans, es), co-located in hook folders as `<locale>/<name>.md`; guides under `docs/<locale>/`
- **JSDoc required**: Every public API must have `@description` + `@example` + `@param` + `@returns`
- **English API docs are generated**: `yarn docs:gen <name>` (JSDoc → Markdown). Do not hand-edit English API `.md` files
- **Translations**: written with the local AI harness — draft from the English source, review with the `translation-reviewer` agent (`.claude/agents/agent-translation-reviewer.md`, glossary inside). Nothing in CI translates. A PR that changes an English doc updates every translated counterpart
- **VitePress**: Used for documentation site; rewrites map source docs to clean URLs. Untranslated pages fall back to English with a banner
- **Co-location**: Docs live inside package source, not in separate docs/ tree
- **Homepage**: `https://react-simplikit.slash.page`

## Commit Convention

Format: `<type>(<scope>): <description>`

- **Types**: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`
- **Scope**: the hook, component, util or area the change touches (`useToggle`, `docs`, `codemod`, `ci`); omit when it spans the package
- Examples: `feat(useKeyboardHeight): add a threshold option`, `fix(docs): restore the anchor pins`, `chore: bump vitepress`

## PR Checklist

- [ ] Lint, format and types pass (`yarn test`)
- [ ] Tests pass with 100% coverage (`yarn test:coverage`)
- [ ] JSDoc with `@description` + `@example`
- [ ] Changeset added (if user-facing change)

## Release Flow

Uses **Changesets** + **GitHub Actions OIDC** for automated releases.

```
PR with changeset merged → release.yml triggers
  → changesets/action detects changeset → creates "Version PR"
  → Version PR merged → changesets/action: has-changesets=false
  → action runs `publish-script` (changeset publish → `yarn npm publish`), pushes tags, creates GitHub Releases
```

### Changesets v3 + Yarn PnP

- `changesets/action` v2 requires `@changesets/cli` v3 — bump both majors together.
- `.changeset/config.json` points `changelog` at the shim `.changeset/changelog.mjs`, not `@changesets/changelog-github` directly — the bare package name does not resolve under PnP (see the shim). Do not "simplify" it back.

### Critical: publishConfig does NOT work with npm

**npm does NOT support `publishConfig` overrides for manifest fields** (`main`, `types`, `module`, `exports`). Only `access`, `registry`, `tag` are supported. See [npm/cli#7586](https://github.com/npm/cli/issues/7586).

- `yarn npm publish` DOES support publishConfig field overrides
- `changeset publish` v3 calls `yarn npm publish` for Yarn Berry, but manifests must stay valid for plain `npm pack` (`verify-pack`)
- Therefore: **always declare `main`/`types`/`module`/`exports` at the top level** of package.json
- `publishConfig` should only contain `access: "public"`
- A bin-only package declares `bin` instead and has no `main`/`types`/`module`/`exports`. `packages/codemods` is one; `bin` must point at the built `dist/bin/codemods.cjs`, and changing it requires re-running `yarn install` because `yarn.lock` records the value

### OIDC Trusted Publishing

- npm auth uses GitHub Actions OIDC (no secret tokens needed)
- Requires `id-token: write` permission in workflow
- The OIDC exchange is done by Yarn (`yarn npm publish`; the pinned `yarnPath` 4.18 supports it), not by the npm CLI
- Do NOT reinstate `npm install -g npm@latest` — it is unpinned, and it broke the release job once npm 12 raised its Node floor above `.nvmrc`
- Publish runs via the action's `publish-script`; it must keep invoking the Changesets CLI (it reads `CHANGESETS_OUTPUT` to know what to tag/release)
- Provenance: `YARN_NPM_PUBLISH_PROVENANCE: true` — `NPM_CONFIG_PROVENANCE` is ignored by Yarn

### Snapshot/Canary Releases

```bash
GITHUB_TOKEN=$(gh auth token) yarn changeset version --snapshot canary
yarn changeset publish --tag canary  # Requires npm login + OTP
```

## Package Structure

```
packages/
├── react-simplikit/   # react-simplikit — the library
│   ├── src/           # Source (hooks, components, utils)
│   ├── dist/          # Build output (per-module, mirrors src/)
│   └── package.json
├── codemods/          # @react-simplikit/codemods — bin-only CLI
│   ├── src/           # bin/ (CLI, jscodeshift runner) and transforms/ (one file per transform)
│   ├── test/          # e2e suite that spawns the built bin
│   └── package.json   # declares `bin`, no main/types/module/exports
└── plugin/            # agent plugin — no package.json, not a workspace, not on npm
    ├── .claude-plugin/            # plugin.json for Claude Code
    ├── .codex-plugin/             # plugin.json for Codex
    └── skills/
        ├── react-simplikit/         # generated by `yarn skill:gen`, gated by `yarn test:skill`
        └── react-simplikit-codemod/ # hand-written
```

## package.json Convention

```jsonc
{
  "main": "./dist/index.cjs", // CJS entry (top level, NOT in publishConfig)
  "module": "./dist/index.mjs", // ESM entry for bundlers
  "types": "./dist/index.d.cts", // TypeScript types
  "exports": {
    // Modern Node.js/bundler resolution
    ".": {
      "import": { "types": "...", "default": "..." },
      "require": { "types": "...", "default": "..." },
    },
  },
  "publishConfig": {
    "access": "public", // ONLY access here, nothing else
  },
}
```
