# useBodyScrollLock

`useBodyScrollLock` is a React hook that locks body scroll while the component is mounted.
It automatically locks on mount and unlocks on unmount.
It is useful for overlay components such as modals and drawers that must keep the page behind them from scrolling.

## Interface

```ts
function useBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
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

### Basic usage

```tsx
function Modal() {
  useBodyScrollLock();
  return <div className="modal">Modal content</div>;
}
```

### Keep the page from shifting when the scrollbar disappears

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
  return <div className="modal">Modal content</div>;
}
```

### Multiple modals - single lock pattern

```tsx
// Lock once at the parent level instead of in every overlapping modal
function BodyScrollLock() {
  useBodyScrollLock();
  return null;
}

function App() {
  const hasModal = showModal1 || showModal2;

  return (
    <>
      {hasModal && <BodyScrollLock />}
      {showModal1 && <Modal1 />}
      {showModal2 && <Modal2 />}
    </>
  );
}
```

## Notes

- **SSR safety**: The lock is applied inside `useEffect`, which only runs on the client, so the hook is safe during server-side rendering.
- **Automatic cleanup**: The lock is released when the component unmounts.
- **Multiple modals**: When several modals overlap, lock once at the parent level instead of in each modal to avoid conflicts and keep the behaviour consistent.
- **Scrollbar gap**: With `reserveScrollbarGap`, the body's `padding-right` grows by the scrollbar width while locked and goes back to its previous inline value on unlock. Pages that already pad the body themselves for the scrollbar should leave it off to avoid reserving the gap twice. It does not move `position: fixed` elements.
- **How it locks**: `enableBodyScrollLock` fixes the `body` in place (`position: fixed` with `overflow: hidden`) and saves the scroll position in a data attribute; `disableBodyScrollLock` puts back the inline styles the `body` had before the lock, except those other code changed while it was locked, and jumps back to the saved position, even when the root element (`html`) has `scroll-behavior: smooth`.
