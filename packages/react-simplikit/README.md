# react-simplikit

[![npm version](https://img.shields.io/npm/v/react-simplikit.svg)](https://www.npmjs.com/package/react-simplikit)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE)
[![codecov](https://codecov.io/gh/toss/react-simplikit/graph/badge.svg?token=RHVOZ3J3TU)](https://codecov.io/gh/toss/react-simplikit)

English | [한국어](https://github.com/toss/react-simplikit/blob/main/README-ko_kr.md) | [日本語](https://github.com/toss/react-simplikit/blob/main/README-ja_jp.md) | [简体中文](https://github.com/toss/react-simplikit/blob/main/README-zh_hans.md) | [Español](https://github.com/toss/react-simplikit/blob/main/README-es.md)

React hooks, components and utilities that help you write React the way React is meant to be written.

## Features

- **Close to React** - Follows React's own patterns and leaves its lifecycle alone
- **Small and explicit** - One job per API, with no hidden logic
- **Reliable in every environment** - 100% test coverage, SSR-safe and fully typed
- **No dependencies beyond React** - React is the only peer dependency, and the library is tree-shakeable

The [design principles](https://react-simplikit.slash.page/intro.html#design-principles) explain each of these.

## Installation

```bash
npm install react-simplikit
# or
yarn add react-simplikit
# or
pnpm add react-simplikit
```

## Quick Start

Use `useDebouncedCallback` to call your search function after the user stops typing for 300 ms. In this example, `searchAPI` is the search function provided by your application.

```tsx
import { useState } from 'react';
import { useDebouncedCallback } from 'react-simplikit';

function SearchInput() {
  const [query, setQuery] = useState('');

  const debouncedSearch = useDebouncedCallback({
    callback: (value: string) => {
      // Actual API call
      searchAPI(value);
    },
    debounceMs: 300,
  });

  return (
    <input
      value={query}
      onChange={e => {
        setQuery(e.target.value);
        debouncedSearch(e.target.value);
      }}
      placeholder="Enter search term"
    />
  );
}
```

Pending calls are cancelled automatically when the component unmounts.

## What's Included

- **Hooks** — state and logic (`useToggle`, `useDebouncedState`, `useList`, …), browser events (`useIntersectionObserver`, `useOutsideClickEffect`, …) and mobile web (`useAvoidKeyboard`, `useSafeAreaInset`, `useVisualViewport`, …)
- **Components** — `SwitchCase`, `Separated`, `ImpressionArea`
- **Utils** — `buildContext`, `mergeProps`, `mergeRefs`, and mobile web helpers such as `isIOS` and `getKeyboardHeight`

The full list with a one-line description each is on the [reference page](https://react-simplikit.slash.page/reference.html).

## AI Integration

Help your AI coding assistant find existing hooks, components and utilities, and check import and SSR rules with the included agent skill.

```bash
npx skills add toss/react-simplikit --skill react-simplikit
```

See the [AI Integration guide](https://react-simplikit.slash.page/ai-integration.html) for setup details. Agents can also use [llms.txt](https://react-simplikit.slash.page/llms.txt) to find API documentation.

## Documentation

[Common use cases](https://react-simplikit.slash.page/use-cases.html) lists the APIs by the problem they solve.

Visit [react-simplikit.slash.page](https://react-simplikit.slash.page) for full documentation.

## Contributing

Contributions from everyone are welcome. Read the [contributing guide](https://github.com/toss/react-simplikit/blob/main/.github/CONTRIBUTING.md) to get started.

## License

MIT © Viva Republica, Inc. See [LICENSE](https://github.com/toss/react-simplikit/blob/main/LICENSE) for details.
