# AGENTS.md

Project conventions for AI coding assistants.

## Philosophy

**Write React the way React is meant to be written.** Every decision in this repository follows from that sentence.

- [Design principles](./docs/intro.md#design-principles) explain what it means for the library.
- The [contributing guide](./docs/contributing.md) turns the principles into rules for scope, arguments, return values, server rendering, browser hooks, tests and JSDoc.

Read both before you add or change a public API. This file covers only what they leave out.

## Packages

- `react-simplikit` (`packages/react-simplikit`): React hooks, components and utils.
- `@react-simplikit/codemods` (`packages/codemods`): a bin-only CLI that runs upgrade codemods on consumer codebases (`mobile-to-root`, `v0-to-v1`).
- `packages/plugin`: agent skills for Claude Code (through the root `.claude-plugin/marketplace.json`), Codex and skills.sh. It has no `package.json`, so it is neither a workspace nor on npm. `yarn skill:gen` generates `skills/react-simplikit` from the public exports, and `yarn test:skill` fails when the committed copy differs. `skills/react-simplikit-codemod` is hand-written.

The rules below describe the library. Exceptions for the CLI are noted where they apply.

## Architecture

Imports go in one direction, and circular imports are not allowed.

```
components → hooks → utils → _internal
```

## File structure

```
packages/react-simplikit/src/
├── hooks/                          # components/ and utils/ have the same shape
│   └── useHookName/
│       ├── index.ts                # Re-export
│       ├── useHookName.ts          # Implementation
│       ├── useHookName.test.ts     # Tests
│       ├── useHookName.ssr.test.ts # SSR tests
│       ├── useHookName.md          # English docs, generated from the JSDoc
│       └── <locale>/useHookName.md # Translations (ko, ja, zh-Hans, es)
└── index.ts                        # Public exports, sorted alphabetically
```

Some folders, and the files the scaffold command creates, use `.spec.ts` instead of `.test.ts`. Keep the name a folder already uses.

## Coding standards

- Use `type`, not `interface`.
- Compare explicitly instead of relying on truthiness. Use `== null` and `!= null` to check for both `null` and `undefined`, and `!== undefined` only when the difference between them matters.
- Return early instead of nesting `if` and `else`.
- Declare functions with the `function` keyword. Use arrow functions for short inline callbacks.
- Pass a named function to `useEffect`, as in `useEffect(function handleResize() { ... }, [])`.
- Use `.ts` and `.tsx` extensions in source imports. tsdown rewrites them to `.mjs` and `.cjs`.
- Don't use `any` in implementation code. For the parameter list of a function the caller passes in, use `CallerTypedArgs` from `src/_internal/types.ts`.
- Use named exports only. The exception is a transform in `packages/codemods/src/transforms/`, which jscodeshift loads through its default export.
- Don't add runtime dependencies to `react-simplikit`. `@react-simplikit/codemods` is a development tool and declares its own.

tsdown adds a `"use client"` banner to every emitted file.

## Testing

- Vitest enforces 100% coverage in both packages.
- The codemods package excludes `src/bin/*.ts` and `constants.ts` from coverage. The end-to-end suite runs the built bin in a child process, where v8 cannot attribute lines, and `constants.ts` has no executable statements. The behavior of an excluded file still needs a test, so the end-to-end suite checks `-v`, `-h` and the exit codes.

## Documentation

- English is the source. The other locales are registered in `.vitepress/locales.mts`. Guides live in `docs/<locale>/`, and API pages live next to the source.
- Don't edit an English API page by hand. Change the JSDoc and run `yarn docs:gen <name>`.
- A pull request that changes an English page updates every translation of it. A page without a translation falls back to English with a banner.
- Draft translations from the English source, then review them with `.claude/agents/agent-translation-reviewer.md`, which holds the glossary. Nothing in CI translates.

## Commits and branches

- Commit message: `<type>(<scope>): <description>`, as in `feat(useKeyboardHeight): add a threshold option`.
- Type: `feat`, `fix`, `docs`, `chore`, `refactor` or `test`.
- Scope: the hook, component, util or area the change touches (`useToggle`, `docs`, `codemod`, `ci`). Leave it out when the change spans the package.
- Branch name: `<type>/<name>` in lowercase English with hyphens, as in `fix/ssr-hydration-mismatch`.

## Commands

```bash
yarn build          # Build all packages (tsdown)
yarn test           # Lint, format check and type check
yarn test:spec      # Run tests (Vitest)
yarn test:coverage  # Run tests with the coverage threshold
yarn test:docs      # Build the site and verify the documentation
yarn test:skill     # Check that the generated skill is up to date
yarn fix            # Fix lint and format
yarn changeset      # Create a changeset
```

Before you open a pull request, run `yarn test` and `yarn test:coverage`, and add a changeset if the change affects a published package.

## Package manifests

- Declare `main`, `module`, `types` and `exports` at the top level of `package.json`. npm doesn't support overriding them in `publishConfig` ([npm/cli#7586](https://github.com/npm/cli/issues/7586)). Yarn does, but the manifest must also work with plain `npm pack`, which `yarn verify:pack` checks.
- Keep only `access: "public"` in `publishConfig`.
- A bin-only package such as `packages/codemods` declares `bin` instead, and it must point at the built `dist/bin/codemods.cjs`. Run `yarn install` after you change it, because `yarn.lock` records the value.

## Releases

Changesets and GitHub Actions automate releases. Merging a pull request with a changeset creates a version pull request, and merging that one publishes to npm, pushes tags and creates GitHub Releases.

- Upgrade `changesets/action` and `@changesets/cli` together. Version 2 of the action requires version 3 of the CLI.
- Keep `changelog` in `.changeset/config.json` pointing at `.changeset/changelog.mjs`. The package name `@changesets/changelog-github` doesn't resolve under Yarn PnP.
- Keep `publish-script` calling the Changesets CLI. It reads `CHANGESETS_OUTPUT` to decide what to tag and release.
- npm authentication uses OIDC, so the workflow needs `id-token: write`. Yarn exchanges the token, not the npm CLI.
- Don't add `npm install -g npm@latest` back to the workflow. It is unpinned, and it broke the release job when npm 12 raised its minimum Node.js version above `.nvmrc`.
- Provenance comes from `YARN_NPM_PUBLISH_PROVENANCE: true`. Yarn ignores `NPM_CONFIG_PROVENANCE`.

To publish a canary snapshot, log in to npm and run the following commands. The second one asks for a one-time password.

```bash
GITHUB_TOKEN=$(gh auth token) yarn changeset version --snapshot canary
yarn changeset publish --tag canary
```
