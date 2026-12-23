import { useEffect } from 'react';

import { disableBodyScrollLock } from '../../utils/disableBodyScrollLock/index.ts';
import { enableBodyScrollLock } from '../../utils/enableBodyScrollLock/index.ts';

const LOCK_COUNT_ATTR = 'data-simplikit-scroll-lock-count';

export type UseBodyScrollLockOptions = {
  enabled?: boolean;
  reserveScrollbarGap?: boolean;
};

/**
 * @description
 * `useBodyScrollLock` is a React hook that locks body scroll while the component is mounted.
 * It automatically locks on mount and unlocks on unmount.
 * It is useful for overlay components such as modals and drawers that must keep the page behind them from scrolling.
 *
 * @param {Object} [options] - Options for the scroll lock.
 * @param {boolean} [options.enabled=true] - Whether to lock body scroll. Setting it to `false` releases the lock without unmounting the component.
 * @param {boolean} [options.reserveScrollbarGap=false] - Keeps the scrollbar's width as `padding-right` on the body while locked, so the page does not shift sideways when the scrollbar disappears.
 *
 * @example
 * <caption>Basic usage</caption>
 * function Modal() {
 *   useBodyScrollLock();
 *   return <div className="modal">Modal content</div>;
 * }
 *
 * @example
 * <caption>Overlay that stays mounted</caption>
 * function Drawer({ isOpen }: { isOpen: boolean }) {
 *   useBodyScrollLock({ enabled: isOpen });
 *   return <aside className={isOpen ? 'drawer open' : 'drawer'}>Drawer content</aside>;
 * }
 *
 * @example
 * <caption>Keep the page from shifting when the scrollbar disappears</caption>
 * function Modal() {
 *   useBodyScrollLock({ reserveScrollbarGap: true });
 *   return <div className="modal">Modal content</div>;
 * }
 *
 * @example
 * <caption>Nested modals</caption>
 * // Each overlay locks on its own; closing the dialog keeps the body locked while the modal is open
 * function Modal() {
 *   useBodyScrollLock();
 *   const [confirming, setConfirming] = useState(false);
 *
 *   return (
 *     <div className="modal">
 *       <button onClick={() => setConfirming(true)}>Delete</button>
 *       {confirming && <ConfirmDialog onClose={() => setConfirming(false)} />}
 *     </div>
 *   );
 * }
 *
 * function ConfirmDialog({ onClose }: { onClose: () => void }) {
 *   useBodyScrollLock();
 *   return <button onClick={onClose}>Cancel</button>;
 * }
 *
 * @remarks
 * - **SSR safety**: The lock is applied inside `useEffect`, which only runs on the client, so the hook is safe during server-side rendering.
 * - **Automatic cleanup**: The lock is released when the component unmounts.
 * - **Multiple modals**: When several components using the hook hold the lock at once, the `body` stays locked until the last lock is released. Only the hook counts its locks, so calling `disableBodyScrollLock` directly unlocks the `body` regardless.
 * - **Scrollbar gap**: With `reserveScrollbarGap`, the body's `padding-right` grows by the scrollbar width while locked and goes back to its previous inline value on unlock. Nothing is added when the page keeps the scrollbar space while locked, for example with `scrollbar-gutter: stable`. Pages that already pad the body themselves for the scrollbar should leave it off to avoid reserving the gap twice. It does not move `position: fixed` elements.
 * - **How it locks**: `enableBodyScrollLock` fixes the `body` in place (`position: fixed` with `overflow: hidden`) and saves the scroll position in a data attribute; `disableBodyScrollLock` puts back the inline styles the `body` had before the lock, except those other code changed while it was locked, and jumps back to the saved position, even when the root element (`html`) has `scroll-behavior: smooth`.
 */
export function useBodyScrollLock({
  enabled = true,
  reserveScrollbarGap = false,
}: UseBodyScrollLockOptions = {}): void {
  useEffect(
    function lockBodyScroll() {
      if (!enabled) {
        return;
      }

      acquireBodyScrollLock(reserveScrollbarGap);

      return releaseBodyScrollLock;
    },
    [enabled, reserveScrollbarGap]
  );
}

function acquireBodyScrollLock(reserveScrollbarGap: boolean): void {
  setLockCount(getLockCount() + 1);
  enableBodyScrollLock({ reserveScrollbarGap });
}

function releaseBodyScrollLock(): void {
  const remaining = getLockCount() - 1;

  if (remaining > 0) {
    setLockCount(remaining);
    return;
  }

  document.body.removeAttribute(LOCK_COUNT_ATTR);
  disableBodyScrollLock();
}

function getLockCount(): number {
  const count = Number(document.body.getAttribute(LOCK_COUNT_ATTR));
  return Number.isNaN(count) ? 0 : count;
}

function setLockCount(count: number): void {
  document.body.setAttribute(LOCK_COUNT_ATTR, count.toString());
}
