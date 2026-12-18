# useBodyScrollLock

`useBodyScrollLock` is a React hook that locks body scroll while the component is mounted.
It automatically locks on mount and unlocks on unmount.
It is useful for overlay components such as modals and drawers that must keep the page behind them from scrolling.

## Interface

```ts
function useBodyScrollLock(): void;
```

### Parameters

This function does not accept any parameters.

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

### Nested modals

```tsx
// Each overlay locks on its own; closing the dialog keeps the body locked while the modal is open
function Modal() {
  useBodyScrollLock();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="modal">
      <button onClick={() => setConfirming(true)}>Delete</button>
      {confirming && <ConfirmDialog onClose={() => setConfirming(false)} />}
    </div>
  );
}

function ConfirmDialog({ onClose }: { onClose: () => void }) {
  useBodyScrollLock();
  return <button onClick={onClose}>Cancel</button>;
}
```

## Notes

- **SSR safety**: The lock is applied inside `useEffect`, which only runs on the client, so the hook is safe during server-side rendering.
- **Automatic cleanup**: The lock is released when the component unmounts.
- **Multiple modals**: When several components using the hook are mounted at once, the `body` stays locked until the last of them unmounts. Only the hook counts its locks; calling `enableBodyScrollLock` or `disableBodyScrollLock` directly is not counted, so a direct `disableBodyScrollLock` call still unlocks the `body`.
- **How it locks**: `enableBodyScrollLock` fixes the `body` in place (`position: fixed` with `overflow: hidden`) and saves the scroll position in a data attribute; `disableBodyScrollLock` puts back the inline styles the `body` had before the lock, except those other code changed while it was locked, and jumps back to the saved position, even when the root element (`html`) has `scroll-behavior: smooth`.
