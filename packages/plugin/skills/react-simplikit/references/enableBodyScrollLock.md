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

- **Scrollbar gap**: With `reserveScrollbarGap`, the body's `padding-right` grows by the scrollbar width while locked and goes back to its previous inline value on unlock. Nothing is added when the page keeps the scrollbar space while locked, for example with `scrollbar-gutter: stable`. Pages that already pad the body themselves for the scrollbar should leave it off to avoid reserving the gap twice. It does not move `position: fixed` elements.
