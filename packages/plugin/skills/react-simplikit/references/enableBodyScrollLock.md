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
        'Keeps the scrollbar\'s width as <code>padding-right</code> on the body while locked, so the page does not shift sideways when the scrollbar disappears.',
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

## Notes

- **Scrollbar gap**: Leave `reserveScrollbarGap` off if the page already pads the `body` for the scrollbar. Only the `body` is padded, so `position: fixed` and `position: absolute` elements can still shift.
