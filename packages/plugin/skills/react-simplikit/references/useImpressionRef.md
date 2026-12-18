# useImpressionRef

`useImpressionRef` is a React hook that measures the time a specific DOM element is visible on the screen and executes callbacks when the element enters or exits the viewport.
It uses `IntersectionObserver` and the `Visibility API` to track the element's visibility.

## Interface

```ts
function useImpressionRef<Element extends HTMLElement>(
  options: UseImpressionRefOptions
): (element: Element | null) => void;
```

### Parameters

<Interface
  required
  name="options"
  type="UseImpressionRefOptions"
  description="Options for tracking the element's visibility."
  :nested="[
    {
      name: 'options.onImpressionStart',
      type: '() => void',
      required: false,
      description:
        'Callback function executed when the element enters the view',
    },
    {
      name: 'options.onImpressionEnd',
      type: '() => void',
      required: false,
      description: 'Callback function executed when the element exits the view',
    },
    {
      name: 'options.timeThresholdMs',
      type: 'number',
      required: false,
      defaultValue: '0',
      description:
        'Minimum time the element must stay visible without interruption before <code>onImpressionStart</code> is called (in milliseconds)',
    },
    {
      name: 'options.areaThreshold',
      type: 'number',
      required: false,
      defaultValue: '0',
      description: 'Minimum ratio of the element that must be visible (0 to 1)',
    },
    {
      name: 'options.rootMargin',
      type: 'string',
      required: false,
      description: 'Margin to adjust the detection area',
    },
  ]"
/>

### Return Value

<Interface
  name=""
  type="(element: Element | null) => void"
  description="A function to set the element. Attach this function to the <code>ref</code> attribute, and the callbacks will be executed whenever the element's visibility changes."
/>

## Example

```tsx
import { useImpressionRef } from 'react-simplikit';

function Component() {
  const ref = useImpressionRef<HTMLDivElement>({
    onImpressionStart: () => console.log('Element entered view'),
    onImpressionEnd: () => console.log('Element exited view'),
    timeThresholdMs: 1000,
    areaThreshold: 0.5,
  });

  return <div ref={ref}>Track my visibility!</div>;
}
```
