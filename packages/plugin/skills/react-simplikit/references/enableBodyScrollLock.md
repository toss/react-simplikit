# enableBodyScrollLock

`enableBodyScrollLock` is a utility function that locks the body scroll.
It prevents the body from scrolling by applying fixed positioning.
This is useful when opening modals, drawers, or other overlay components.

Safe to call in SSR environment (no-op on server).
Calling multiple times has no effect until unlocked.

## Interface

```ts
function enableBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
```

### Parameters

<Interface
  name="options"
  type="EnableBodyScrollLockOptions"
  description="Options for the lock."
  :nested="[
    {
      name: 'options.reserveScrollbarGap',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'Whether to fill the space left by the scrollbar with <code>padding-right</code> on the body, so the page does not shift sideways while locked. <code>position: fixed</code> and <code>position: absolute</code> elements can still shift.',
    },
  ]"
/>

### Return Value

This function does not return anything.

## Example

```tsx
// When modal opens
enableBodyScrollLock();

// When modal closes
disableBodyScrollLock();
```

### Keep the page from shifting when the scrollbar disappears

```tsx
enableBodyScrollLock({ reserveScrollbarGap: true });
```
