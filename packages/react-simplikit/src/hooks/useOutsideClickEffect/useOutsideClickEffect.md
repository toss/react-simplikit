# useOutsideClickEffect

`useOutsideClickEffect` is a React hook that triggers a callback when a click event occurs outside the specified container(s).
It is useful for closing modals, dropdowns, tooltips, and other UI components when clicking outside.
To treat several elements as inside without keeping each of them in state, use [`useOutsideClickRef`](/hooks/useOutsideClickRef), which returns one ref to attach to all of them.

## Interface

```ts
function useOutsideClickEffect(
  container: HTMLElement | (HTMLElement | null)[] | null,
  options: Object
): void;
```

### Parameters

<Interface
  required
  name="container"
  type="HTMLElement | (HTMLElement | null)[] | null"
  description="A single HTML element, an array of HTML elements or <code>null</code> values, or <code>null</code>. <code>null</code> entries are ignored. If no HTML elements remain, <code>onOutsideClick</code> is not executed."
/>

<Interface
  required
  name="options"
  type="Object"
  description="The options object."
  :nested="[
    {
      name: 'options.onOutsideClick',
      type: '() => void',
      required: true,
      description:
        'A function that is executed when clicking outside the specified container(s).',
    },
  ]"
/>

### Return Value

This function does not return anything.

## Example

```tsx
import { useOutsideClickEffect } from 'react-simplikit';
import { useState } from 'react';

function Example() {
  const [wrapperEl, setWrapperEl] = useState<HTMLDivElement | null>(null);

  useOutsideClickEffect(wrapperEl, {
    onOutsideClick: () => {
      console.log('Outside clicked!');
    },
  });

  return <div ref={setWrapperEl}>Content</div>;
}
```
