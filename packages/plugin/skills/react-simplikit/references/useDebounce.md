# useDebounce

::: warning Deprecated
This hook will be removed in v2.
Use [`useDebouncedCallback`](/hooks/useDebouncedCallback) to debounce a callback,
[`useDebouncedState`](/hooks/useDebouncedState) to debounce a state update,
or [`useDebouncedValue`](/hooks/useDebouncedValue) to get a debounced value.
:::

`useDebounce` is a React hook that returns a debounced version of the provided callback function.
It helps optimize event handling by delaying function execution and grouping multiple calls into one.

With the default options, the last call runs after `debounceMs` milliseconds without another call.
Pending calls are cancelled when the component unmounts or when `debounceMs`, `leading`, or `trailing` changes.
Calling `.cancel()` only cancels a pending callback, not an already-started network request.
The example displays the query locally. To search a server, pass your application's
search callback as the first argument to `useDebounce`.

## Interface

```ts
function useDebounce<F extends (...args: any[]) => unknown>(
  callback: F,
  debounceMs: number,
  options?: DebounceOptions
): ((...args: Parameters<F>) => void) & { cancel: () => void };
```

### Parameters

<Interface
  required
  name="callback"
  type="F"
  description="The function to debounce."
/>

<Interface
  required
  name="debounceMs"
  type="number"
  description="The number of milliseconds to delay the function execution."
/>

<Interface
  name="options"
  type="DebounceOptions"
  description="Configuration options for debounce behavior."
  :nested="[
    {
      name: 'options.leading',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'If <code>true</code>, the function is called at the start of the sequence.',
    },
    {
      name: 'options.trailing',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        'If <code>true</code>, the function is called at the end of the sequence.',
    },
  ]"
/>

### Return Value

<Interface
  name=""
  type="((...args: Parameters<F>) => void) & { cancel: () => void }"
  description="A debounced function that delays invoking the callback. It also includes a <code>cancel</code> method to cancel any pending debounced execution."
/>

## Example

```tsx
import { useState } from 'react';
import { useDebounce } from 'react-simplikit';

export function SearchInput() {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const debouncedSearch = useDebounce(setSubmittedQuery, 300);

  return (
    <section>
      <label>
        Search
        <input
          value={query}
          onChange={event => {
            setQuery(event.target.value);
            debouncedSearch(event.target.value);
          }}
        />
      </label>
      <output aria-live="polite">{submittedQuery}</output>
      <button type="button" onClick={() => debouncedSearch.cancel()}>
        Cancel pending update
      </button>
    </section>
  );
}
```
