# usePageVisibilityEffect

`usePageVisibilityEffect` is a React hook that listens to changes in the document's visibility state and triggers a callback.
In v0 this hook was named `useVisibilityEvent`. The old name still works but is deprecated.

## Interface

```ts
function usePageVisibilityEffect(options: object): void;
```

### Parameters

<Interface
  required
  name="options"
  type="object"
  description="Configuration for the hook."
  :nested="[
    {
      name: 'options.onChange',
      type: '(visibilityState: \'visible\' | \'hidden\') => void',
      required: true,
      description:
        'A function to be called when the visibility state changes. It receives the current visibility state (\'visible\' or \'hidden\') as an argument.',
    },
    {
      name: 'options.immediate',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'If true, <code>onChange</code> is invoked immediately upon mounting with the current visibility state.',
    },
  ]"
/>

### Return Value

This function does not return anything.

## Example

```tsx
import { usePageVisibilityEffect } from 'react-simplikit';

function Component() {
  usePageVisibilityEffect({
    onChange: visibilityState => {
      console.log(`Document is now ${visibilityState}`);
    },
  });

  return <p>Check the console for visibility changes.</p>;
}
```
