# useDebouncedValue

`useDebouncedValue` is a React hook that returns a debounced copy of the given value.
The caller keeps owning the state; the hook only delays how quickly the returned value follows it.
The returned value updates `debounceMs` milliseconds after the last change, which is useful for
deriving a search query or a validation input from fast-changing state.

Pending updates are cancelled when the component unmounts. The example displays the
delayed query without requiring a search service or an additional component.

On the first render and on the server the value is returned as is. A change is never scheduled
on mount, so with `leading: true` the first change after mount is applied immediately.
If both `leading` and `trailing` are `false`, the returned value never updates.

The value is compared by reference. Passing a new object or array on every render keeps
the returned value updating every `debounceMs` milliseconds; stabilize the reference first, for
example with `usePreservedReference`.

## Interface

```ts
function useDebouncedValue<T>(value: T, options: Object): T;
```

### Parameters

<Interface
  required
  name="value"
  type="T"
  description="The value to debounce."
/>

<Interface
  required
  name="options"
  type="Object"
  description="Configuration options for debounce behavior."
  :nested="[
    {
      name: 'options.debounceMs',
      type: 'number',
      required: true,
      description:
        'The number of milliseconds to wait after the last change before updating.',
    },
    {
      name: 'options.leading',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'If <code>true</code>, the first change after an idle period is applied immediately.',
    },
    {
      name: 'options.trailing',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        'If <code>true</code>, the last change is applied after <code>debounceMs</code> milliseconds.',
    },
  ]"
/>

### Return Value

<Interface name="" type="T" description="The debounced value." />

## Example

```tsx
import { useDebouncedValue } from 'react-simplikit';
import { useState } from 'react';

function SearchInput() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, { debounceMs: 300 });

  return (
    <>
      <label>
        Search
        <input value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <output aria-live="polite">{debouncedQuery}</output>
    </>
  );
}
```
