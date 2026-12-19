import { useEffect } from 'react';

import { disableBodyScrollLock } from '../../utils/disableBodyScrollLock/index.ts';
import { enableBodyScrollLock, type EnableBodyScrollLockOptions } from '../../utils/enableBodyScrollLock/index.ts';

/**
 * @description
 * `useBodyScrollLock` is a React hook that locks body scroll while the component is mounted.
 * It automatically locks on mount and unlocks on unmount.
 * It is useful for overlay components such as modals and drawers that must keep the page behind them from scrolling.
 *
 * @param {EnableBodyScrollLockOptions} [options] - Options for the lock.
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
 * <caption>Keep the page from shifting when the scrollbar disappears</caption>
 * function Modal() {
 *   useBodyScrollLock({ reserveScrollbarGap: true });
 *   return <div className="modal">Modal content</div>;
 * }
 *
 * @example
 * <caption>Multiple modals - single lock pattern</caption>
 * // Lock once at the parent level instead of in every overlapping modal
 * function BodyScrollLock() {
 *   useBodyScrollLock();
 *   return null;
 * }
 *
 * function App() {
 *   const hasModal = showModal1 || showModal2;
 *
 *   return (
 *     <>
 *       {hasModal && <BodyScrollLock />}
 *       {showModal1 && <Modal1 />}
 *       {showModal2 && <Modal2 />}
 *     </>
 *   );
 * }
 *
 * @remarks
 * - **SSR safety**: The lock is applied inside `useEffect`, which only runs on the client, so the hook is safe during server-side rendering.
 * - **Automatic cleanup**: The lock is released when the component unmounts.
 * - **Multiple modals**: When several modals overlap, lock once at the parent level instead of in each modal to avoid conflicts and keep the behaviour consistent.
 * - **Scrollbar gap**: With `reserveScrollbarGap`, the body's `padding-right` grows by the scrollbar width while locked and goes back to its previous inline value on unlock. Pages that already pad the body themselves for the scrollbar should leave it off to avoid reserving the gap twice. It does not move `position: fixed` elements.
 * - **How it locks**: `enableBodyScrollLock` fixes the `body` in place (`position: fixed` with `overflow: hidden`) and saves the scroll position in a data attribute; `disableBodyScrollLock` puts back the inline styles the `body` had before the lock, except those other code changed while it was locked, and jumps back to the saved position, even when the root element (`html`) has `scroll-behavior: smooth`.
 */
export function useBodyScrollLock({ reserveScrollbarGap = false }: EnableBodyScrollLockOptions = {}): void {
  useEffect(() => {
    enableBodyScrollLock({ reserveScrollbarGap });

    return () => {
      disableBodyScrollLock();
    };
  }, [reserveScrollbarGap]);
}
