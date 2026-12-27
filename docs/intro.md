---
description: React hooks, components and utilities that help you write React the way React is meant to be written
---

# Introduction to react-simplikit

`react-simplikit` is a library of hooks, components and utilities built on one idea: **write React the way React is meant to be written**.

It follows the patterns React already has instead of introducing new ones. The library takes care of the code you would otherwise repeat, such as setting up and cleaning up timers and event listeners, so your components contain only ordinary React code.

## Compare the code

This example searches a list of books. The input updates immediately, and the list updates after typing has stopped for 300 milliseconds. The first tab uses React alone, and the second tab uses `react-simplikit`.

To see how it works, render `<BookSearch />` and type `React`. In a framework with Server Components, place the example in a Client Component (`'use client'`).

::: code-group

```tsx [without-react-simplikit.tsx]
import { useEffect, useState } from 'react';

const books = ['React Handbook', 'TypeScript Guide', 'CSS Patterns'];

function BookSearch() {
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState(query);

  useEffect(
    function debounceSearchQuery() {
      const timeoutId = setTimeout(() => setSearchQuery(query), 300);
      return () => clearTimeout(timeoutId);
    },
    [query]
  );

  const results = books.filter(book =>
    book.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div>
      <label>
        Search books
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      <p role="status">{results.length} results</p>
      <ul>
        {results.map(book => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </div>
  );
}
```

```tsx [with-react-simplikit.tsx]
import { useState } from 'react';
import { useDebouncedValue } from 'react-simplikit';

const books = ['React Handbook', 'TypeScript Guide', 'CSS Patterns'];

function BookSearch() {
  const [query, setQuery] = useState('');
  const searchQuery = useDebouncedValue(query, { debounceMs: 300 });

  const results = books.filter(book =>
    book.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div>
      <label>
        Search books
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      <p role="status">{results.length} results</p>
      <ul>
        {results.map(book => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </div>
  );
}
```

:::

[`useDebouncedValue`](/hooks/useDebouncedValue) declares `searchQuery` as a delayed version of `query`, and the input state stays in `useState`. The hook manages the timer and cancels the pending update when the component unmounts.

## Design principles {#design-principles}

Every API in `react-simplikit` follows these four principles.

### Stay close to React

APIs use the shapes that React developers already know. A hook that manages state returns a tuple like `useState`, and a hook that takes a callback and dependencies takes them in the same order as `useEffect`.

The library doesn't interfere with React's lifecycle either. It relies on React's own behavior and doesn't provide hooks such as `useMount` or `useLifecycles`.

### Keep implementations small and explicit

Each API does one job and contains no hidden logic. You change or extend its behavior by passing options. For example, `useIntersectionObserver` only detects intersection, and you provide the callback and the threshold.

### Work reliably in every environment

- **Tests**: Every function and branch is tested, and test coverage stays at 100%.
- **Server rendering**: APIs are safe to render on the server and are designed to avoid hydration mismatches.
- **Browsers and devices**: iOS Safari and Android Chrome report the visual viewport and the on-screen keyboard differently, and an API such as `window.visualViewport` may be missing. Hooks that read browser state handle these differences, fall back safely when an API is missing, and are verified on real devices.
- **Types**: Parameters, options and return values are fully typed. Implementation code doesn't use `any`, except for the parameters of a function you pass in, as in `usePreservedCallback`.

### Depend on nothing but React

`react-simplikit` has no dependencies other than its peer dependency on React. It is also tree-shakeable, so your bundle includes only what you import.

## Next steps

- [Installation](/installation): Add `react-simplikit` to your project.
- [Common use cases](/use-cases): Find an API by the problem you need to solve.
- [API reference](/reference): Browse every hook, component and utility.
- [Contributing](/contributing): See how the design principles apply to code.

The source code is on [GitHub](https://github.com/toss/react-simplikit).
