# useThrottledValue

`useThrottledValue` is a React hook that returns a throttled copy of the given value.
The caller keeps owning the state; the returned value follows it at most once per `throttleMs` milliseconds,
which is useful for driving expensive renders from scroll position, pointer position, or an element's
size on resize.

On the first render and on the server the value is returned as is. A change is never scheduled
on mount, so the first change after mount is applied immediately when `leading` is `true`.
If both `leading` and `trailing` are `false`, the returned value never updates.

The value is compared by reference. Passing a new object or array on every render keeps
the returned value updating every `throttleMs` milliseconds; stabilize the reference first, for
example with `usePreservedReference`.

## Interface

```ts
function useThrottledValue<T>(value: T, options: Object): T;
```

### Parameters

<Interface
  required
  name="value"
  type="T"
  description="The value to throttle."
/>

<Interface
  required
  name="options"
  type="Object"
  description="Configuration options for throttle behavior."
  :nested="[
    {
      name: 'options.throttleMs',
      type: 'number',
      required: true,
      description: 'The length of the throttle window in milliseconds.',
    },
    {
      name: 'options.leading',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        'If <code>true</code>, the first change in a window is applied immediately.',
    },
    {
      name: 'options.trailing',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        'If <code>true</code>, the last change in a window is applied <code>throttleMs</code> milliseconds after that change.',
    },
  ]"
/>

### Return Value

<Interface name="" type="T" description="The throttled value." />

## Example

```tsx
import { useThrottledValue } from 'react-simplikit';
import { useState } from 'react';

function ScrollProgress() {
  const [scrollY, setScrollY] = useState(0);
  const throttledScrollY = useThrottledValue(scrollY, { throttleMs: 100 });

  return (
    <div onScroll={e => setScrollY(e.currentTarget.scrollTop)}>
      <ProgressBar position={throttledScrollY} />
    </div>
  );
}
```
