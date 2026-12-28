# useResizeObserver

`useResizeObserver` is a React hook that detects size changes of a specific DOM element.
It uses the `ResizeObserver` API to execute a callback whenever the size of the element changes.
The browser also reports the size once when observation starts, so the callback runs right after the element is attached.

## Interface

```ts
function useResizeObserver<Element extends HTMLElement>(
  options: Object
): (element: Element | null) => void;
```

### Parameters

<Interface
  required
  name="options"
  type="Object"
  description="The options object."
  :nested="[
    {
      name: 'options.onResize',
      type: '(entry: ResizeObserverEntry) => void',
      required: true,
      description:
        'A callback function that is executed when the size of the element changes. You can read <code>entry.contentRect</code>, <code>entry.borderBoxSize</code> or <code>entry.contentBoxSize</code> to get the new size.',
    },
    {
      name: 'options.box',
      type: '\'content-box\' | \'border-box\' | \'device-pixel-content-box\'',
      required: false,
      description:
        'The box model whose size changes are observed. The browser uses <code>\'content-box\'</code> when omitted. In a browser that does not support the given value, the element is observed with <code>\'content-box\'</code> instead.',
    },
  ]"
/>

### Return Value

<Interface
  name=""
  type="(element: Element | null) => void"
  description="A function to set the element. Attach this function to the <code>ref</code> attribute, and <code>onResize</code> will be executed whenever the element's size changes."
/>

## Example

```tsx
import { useState } from 'react';
import { useResizeObserver } from 'react-simplikit';

function Component() {
  const [width, setWidth] = useState(0);
  const ref = useResizeObserver<HTMLDivElement>({
    onResize: entry => {
      setWidth(entry.contentRect.width);
    },
  });

  return <div ref={ref}>Width: {width}px</div>;
}
```
