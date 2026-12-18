# useMediaQuery

`useMediaQuery` is a React hook that tells whether the document matches a CSS media query.
It re-renders only when the result changes, so it is cheaper than comparing the window size on every `resize` event.
Use it when the result decides what to render or run, such as a different component per screen size,
a touch-only interaction or an animation that respects `prefers-reduced-motion`. For styling alone, prefer CSS.

## Interface

```ts
function useMediaQuery(query: string, options?: UseMediaQueryOptions): boolean;
```

### Parameters

<Interface
  required
  name="query"
  type="string"
  description="The media query to match, such as <code>'(max-width: 768px)'</code>."
/>

<Interface
  name="options"
  type="UseMediaQueryOptions"
  description="Options for the hook."
  :nested="[
    {
      name: 'options.defaultValue',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'The value returned where the query cannot be evaluated: during server-side rendering, during hydration and in environments without <code>window.matchMedia</code>.',
    },
  ]"
/>

### Return Value

<Interface
  name=""
  type="boolean"
  description="<code>true</code> if the document currently matches the media query, otherwise <code>false</code>."
/>

## Example

### Render a different component per screen size

```tsx
import { useMediaQuery } from 'react-simplikit';

function Menu() {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return isMobile ? <BottomSheetMenu /> : <DropdownMenu />;
}
```

### Respect the reduced motion preference

```tsx
import { useMediaQuery } from 'react-simplikit';

function Confetti() {
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
    { defaultValue: true }
  );

  if (prefersReducedMotion) {
    return null;
  }

  return <ConfettiAnimation />;
}
```

## Notes

- **SSR safety**: The server and the hydration render both return `defaultValue`, so the markup always matches. The hook switches to the real value right after hydration.
- **No flash on later mounts**: A component that mounts after hydration, or in a client-only app, returns the real value from its first render.
