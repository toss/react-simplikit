![react-simplikit](./public/images/og.png)

# react-simplikit &middot; [![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE) [![codecov](https://codecov.io/gh/toss/react-simplikit/graph/badge.svg?token=RHVOZ3J3TU)](https://codecov.io/gh/toss/react-simplikit) [![Discord Badge](https://discord.com/api/guilds/1281071127052943361/widget.png?style=shield)](https://discord.gg/vGXbVjP2nY)

English | [한국어](./README-ko_kr.md) | [日本語](./README-ja_jp.md) | [简体中文](./README-zh_hans.md) | [Español](./README-es.md)

React hooks, components and utilities that help you write React the way React is meant to be written.

## Packages

| Package                                          | Description                                                                                                        | Version                                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| [react-simplikit](./packages/react-simplikit)    | React hooks, components and utils: state and logic, browser events, and mobile web (keyboard, safe area, viewport) | [![npm](https://img.shields.io/npm/v/react-simplikit.svg)](https://www.npmjs.com/package/react-simplikit)                     |
| [@react-simplikit/codemods](./packages/codemods) | Codemods that rewrite a codebase for a `react-simplikit` upgrade                                                   | [![npm](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods) |

## Features

- **Close to React** - Follows React's own patterns and leaves its lifecycle alone
- **Small and explicit** - One job per API, with no hidden logic
- **Reliable in every environment** - 100% test coverage, SSR-safe and fully typed
- **No dependencies beyond React** - React is the only peer dependency, and the library is tree-shakeable

The [design principles](https://react-simplikit.slash.page/intro.html#design-principles) explain each of these.

## Installation

```bash
npm install react-simplikit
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

### Keep a fixed element above the on-screen keyboard

Use the style returned by `useAvoidKeyboard` to move a fixed input above the on-screen keyboard when it opens.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();

  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, ...style }}>
      <input type="text" placeholder="Type a message..." />
    </div>
  );
}
```

## AI Integration

Help your AI coding assistant find existing hooks, components and utilities, and check import and SSR rules with the included agent skill.

```bash
npx skills add toss/react-simplikit --skill react-simplikit
```

See the [AI Integration guide](https://react-simplikit.slash.page/ai-integration.html) for setup details. Agents can also use [llms.txt](https://react-simplikit.slash.page/llms.txt) to find API documentation.

## Documentation

[Common use cases](https://react-simplikit.slash.page/use-cases.html) lists the APIs by the problem they solve.

Visit [react-simplikit.slash.page](https://react-simplikit.slash.page) for full documentation.

## Repository Structure

```
packages/
├── react-simplikit/    # the library
├── codemods/           # @react-simplikit/codemods
└── plugin/             # agent skill for AI coding assistants
```

## Contributing

Contributions from everyone are welcome. Read the [contributing guide](./.github/CONTRIBUTING.md) to get started.

## License

MIT © Viva Republica, Inc. See [LICENSE](./LICENSE) for details.

<a title="Toss" href="https://toss.im">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://static.toss.im/logos/png/4x/logo-toss-reverse.png">
    <img alt="Toss" src="https://static.toss.im/logos/png/4x/logo-toss.png" width="100">
  </picture>
</a>
