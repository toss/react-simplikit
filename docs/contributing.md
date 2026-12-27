# Contributing to react-simplikit

Anyone can contribute to `react-simplikit`. This guide explains what the library accepts, which rules the code follows, and how a change gets released.

## Scope {#scope}

`react-simplikit` accepts two kinds of implementations.

- Hooks, components and utilities that work in every React environment, including browsers, server rendering and React Native
- Hooks and utilities that solve problems specific to browsers and mobile web, such as the on-screen keyboard, safe-area insets and the visual viewport

It doesn't accept implementations that interfere with React's lifecycle or depend on another library. The [design principles](./intro.md#design-principles) explain why.

## Steps {#steps}

1. Create the files with the [scaffold command](#scaffolding).
2. Write the implementation according to the [implementation rules](#implementation-rules), and export it from `packages/react-simplikit/src/index.ts`.
3. Write [tests](#tests) that keep coverage at 100%.
4. Write [JSDoc](#jsdoc) and generate the English documentation from it.
5. Add a [changeset](#changeset) if the change affects a published package.
6. Open a pull request.

To fix a guide or a translation, edit the page and open a pull request. English API pages are generated, so change the [JSDoc](#jsdoc) instead.

## Scaffolding {#scaffolding}

The scaffold command creates the basic files for an implementation.

```bash
yarn run scaffold <name> --type <type>
```

- `name`: The name of the implementation.
- `type`: `component`, `hook` or `util`. You can shorten the option to `--t c`, `--t h` or `--t u`.

For example, `yarn run scaffold useButton --type hook` creates `useButton.ts`, `useButton.spec.ts` and `index.ts` in `packages/react-simplikit/src/hooks/useButton`.

## Implementation rules {#implementation-rules}

These rules apply the [design principles](./intro.md#design-principles) to code.

### Arguments {#arguments}

Values and callbacks with dependencies are positional, as they are in React's own hooks. Everything else goes in an options object, so a new option can be added without a breaking change.

| What the hook takes         | Shape                                                  | Example                                               |
| --------------------------- | ------------------------------------------------------ | ----------------------------------------------------- |
| A value                     | The value, then an options object                      | `useDebouncedValue(query, { debounceMs: 300 })`       |
| Only a callback             | One options object                                     | `useInterval({ onTick, delayMs: 1000 })`              |
| A callback and dependencies | The callback, the dependencies, then an options object | `useConditionalEffect(effect, [page], { condition })` |

### Return values {#return-values}

| What the hook returns                              | Shape              | Example             |
| -------------------------------------------------- | ------------------ | ------------------- |
| A single value                                     | The value itself   | `useDebouncedValue` |
| State and one action                               | `[state, action]`  | `useToggle`         |
| State and two or more actions                      | `[state, actions]` | `useBooleanState`   |
| Any other result, or a result that may gain fields | An object          | `useKeyboardHeight` |

With two or more actions, put them in one object, as in `const [open, { setTrue, setFalse }] = useBooleanState(false)`.

### React and TypeScript {#react-and-typescript}

- Use named exports only.
- Let TypeScript infer types where it can, and don't use `any`. For the parameters of a function the caller passes in, use `CallerTypedArgs` from `src/_internal/types.ts`.
- Pass a named function to `useEffect`, and return a cleanup function when the effect subscribes to an event or starts a timer.

### Server rendering {#server-rendering}

The server has no `window`, and a first client render that differs from the server's HTML causes a hydration mismatch. Return a fixed value until hydration finishes, in one of these two ways.

- If you can read the current value synchronously and subscribe to its changes, use `useSyncExternalStore` and return the fixed value from the server snapshot. `useMediaQuery` works this way.
- Otherwise, start from the fixed value and update it in an effect. `useVisualViewport` works this way.

```ts
const [state, setState] = useState(FIXED_INITIAL_VALUE);

useEffect(function syncBrowserState() {
  setState(readBrowserApi());
}, []);
```

### Browsers and mobile web {#browsers-and-mobile-web}

- Throttle events that fire often, such as `scroll` and `resize`, and skip the update when the value hasn't changed.
- Use `startTransition` for updates that aren't urgent.
- Register a passive event listener when the handler never calls `preventDefault`.
- Handle the differences between platforms instead of supporting only one. For example, when the on-screen keyboard opens, iOS Safari can shift the visual viewport as well as shrink it, while Android Chrome only shrinks it by default.
- Test on real iOS Safari and Android Chrome devices as well, because jsdom can't reproduce the visual viewport or the on-screen keyboard.

## Tests {#tests}

Every implementation needs tests, and coverage must stay at 100%. Cover every branch, every early return and the cleanup function of every effect.

```bash
yarn test:coverage
```

Hooks and components also need a test that renders them on the server. `renderHookSSR.serverOnly` and `renderSSR.serverOnly` render in an environment without `window` and `document`, so reading a browser API during rendering fails the test.

```tsx
it('is safe on server side rendering', () => {
  const result = renderHookSSR.serverOnly(() => useToggle(true));
  const [isOn] = result.current;

  expect(isOn).toBe(true);
});

it('is safe on server side rendering', () => {
  renderSSR.serverOnly(() => <Component>Test Content</Component>);

  expect(screen.getByText('Test Content')).toBeInTheDocument();
});
```

For components, `await renderSSR(() => <Component />)` renders the HTML and then hydrates it, and the test fails if hydration fails. Both steps run in an environment with `window`, so the test doesn't catch a mismatch caused by checking for `window`.

## JSDoc {#jsdoc}

The English API documentation is generated from [JSDoc](https://jsdoc.app/), so you don't write it separately. Write the JSDoc in English, run the following command, and commit the result with your pull request.

```bash
yarn docs:gen <name>
```

Translations are maintained separately. A page without a translation is shown in English with a notice.

::: warning
CI may fail if the JSDoc doesn't follow the rules below.
:::

| Tag            | When to use it                         | Format                                                                                          |
| -------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@description` | Always                                 | What the implementation does                                                                    |
| `@example`     | Always                                 | Code that shows how to use it                                                                   |
| `@param`       | When there are parameters              | `@param {<type>} <name> - <description>`<br>Wrap an optional name in brackets, as in `[<name>]` |
| `@returns`     | When there is a return value           | `@returns {<type>} <description>`                                                               |
| `@deprecated`  | When the API is deprecated             | The replacement and how to switch to it                                                         |
| `@no-docs`     | When the API has no documentation page | The tag alone                                                                                   |

### Object parameters {#object-parameters}

Write a `@param` tag for the object and for each of its properties. To add a list below a description, start each item with `--` instead of `-`.

```ts
/**
 * @param {string} name - Name of the user.
 * @param {Object} [paymentMethod] - Payment information of the user.
 * @param {string} paymentMethod.type - Payment method.
 * @param {string} [paymentMethod.number] - Card or account number.
 *   -- Card or account number without `-`.
 *   -- If the number is a card number, it should be 15 or 16 digits.
 */
```

### Object and tuple return values {#object-and-tuple-return-values}

Describe each member on its own line. To describe the fields of a member, start each line with `:`.

```ts
/**
 * @returns {[Object, () => void]} A tuple containing:
 * - obj `Object` - An object containing:
 *   : label `string` - The label of the input.
 *   : value `string` - The value of the input.
 * - onChange `() => void` - A function to update the value.
 */
```

### Deprecated APIs {#deprecated-apis}

Link to the page of the replacement. The deprecated API keeps its page, and the `@deprecated` text appears there as a warning.

```ts
/**
 * @deprecated Use [`useNew`](https://react-simplikit.slash.page/hooks/useNew) instead.
 */
```

If the API needs no page of its own, such as an old name kept after a rename, add `@no-docs` as well.

```ts
/**
 * @no-docs
 * @deprecated Use `useNew` instead.
 */
```

## Changeset {#changeset}

A changeset records the version bump and the changelog entry for a change. Create one when your change affects a published package, and commit the generated file with your pull request.

```bash
yarn changeset
```

Choose the type of the change, then write a short summary.

- `patch`: Bug fixes and small changes
- `minor`: New features that keep backward compatibility
- `major`: Breaking changes

If you aren't sure which type to choose, ask a maintainer.

## Release {#release}

Releases are automated.

1. When a pull request with a changeset is merged into `main`, a pull request that updates the version is created.
2. When that pull request is merged, the new version is published to npm.

You can check the result in [GitHub Actions](https://github.com/toss/react-simplikit/actions).
