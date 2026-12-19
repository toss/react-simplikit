import { isServer } from '../isServer/index.ts';

/**
 * Data attribute key for storing scroll position
 */
export const SCROLL_POSITION_ATTR = 'data-simplikit-scroll-y';

/**
 * Data attribute key for storing the inline styles the lock overrides
 */
export const BODY_STYLE_ATTR = 'data-simplikit-body-style';

/**
 * Data attribute key for storing the `padding-right` value the lock applied to reserve the scrollbar gap
 */
export const PADDING_RIGHT_ATTR = 'data-simplikit-body-padding-right';

/**
 * Inline style properties the lock overrides.
 * `overflow` must come first: setting it also overwrites `overflow-x` and `overflow-y`.
 */
export const LOCKED_STYLE_PROPERTIES = [
  'overflow',
  'overflow-x',
  'overflow-y',
  'position',
  'top',
  'left',
  'right',
  'bottom',
];

/**
 * Options for `enableBodyScrollLock`.
 */
export type EnableBodyScrollLockOptions = {
  /**
   * Whether to keep the width of the page's scrollbar as `padding-right` on the body while locked.
   * Locking removes a scrollbar that takes up layout space, which makes centered content shift sideways.
   * Has no effect when the lock does not widen the page (overlay scrollbars, `scrollbar-gutter: stable`).
   * @default false
   */
  reserveScrollbarGap?: boolean;
};

/**
 * @description
 * `enableBodyScrollLock` is a utility function that locks the body scroll.
 * It prevents the body from scrolling by applying fixed positioning.
 * This is useful when opening modals, drawers, or other overlay components.
 *
 * Safe to call in SSR environment (no-op on server).
 * Calling multiple times has no effect until unlocked.
 *
 * @param {EnableBodyScrollLockOptions} [options] - Options for the lock.
 * @param {boolean} [options.reserveScrollbarGap=false] - Keeps the scrollbar's width as `padding-right` on the body while locked, so the page does not shift sideways when the scrollbar disappears.
 *
 * @example
 * // When modal opens
 * enableBodyScrollLock();
 *
 * // When modal closes
 * disableBodyScrollLock();
 *
 * @example
 * <caption>Keep the page from shifting when the scrollbar disappears</caption>
 * enableBodyScrollLock({ reserveScrollbarGap: true });
 *
 * @remarks
 * - **Scrollbar gap**: With `reserveScrollbarGap`, the body's `padding-right` grows by the scrollbar width while locked and goes back to its previous inline value on unlock. Nothing is added when the page keeps the scrollbar space while locked, for example with `scrollbar-gutter: stable`. Pages that already pad the body themselves for the scrollbar should leave it off to avoid reserving the gap twice. It does not move `position: fixed` elements.
 */
export function enableBodyScrollLock({ reserveScrollbarGap = false }: EnableBodyScrollLockOptions = {}): void {
  if (isServer()) {
    return;
  }

  if (isBodyScrollLocked()) {
    return;
  }

  const scrollY = window.scrollY;
  const widthBeforeLock = reserveScrollbarGap ? getHtmlWidth() : null;
  saveScrollPosition(scrollY);
  saveBodyStyles();
  applyScrollLockStyles(document.body.style, scrollY);

  if (widthBeforeLock != null) {
    addPaddingRight(getHtmlWidth() - widthBeforeLock);
  }
}

function isBodyScrollLocked(): boolean {
  return document.body.getAttribute(SCROLL_POSITION_ATTR) != null;
}

function saveScrollPosition(scrollY: number): void {
  document.body.setAttribute(SCROLL_POSITION_ATTR, scrollY.toString());
}

function saveBodyStyles(): void {
  const { body } = document;
  const saved = document.createElement('div').style;

  for (const property of [...LOCKED_STYLE_PROPERTIES, 'padding-right']) {
    saved.setProperty(property, body.style.getPropertyValue(property), body.style.getPropertyPriority(property));
  }

  body.setAttribute(BODY_STYLE_ATTR, saved.cssText);
}

export function applyScrollLockStyles(style: CSSStyleDeclaration, scrollY: number | string): void {
  style.overflow = 'hidden';
  style.position = 'fixed';
  style.top = `-${scrollY}px`;
  style.left = '0px';
  style.right = '0px';
  style.bottom = '0px';
}

// `clientWidth` does not work here: with `scrollbar-gutter: stable` it grows even though the page stays in place.
function getHtmlWidth(): number {
  return document.documentElement.getBoundingClientRect().width;
}

function addPaddingRight(gap: number): void {
  if (gap <= 0) {
    return;
  }

  const { body } = document;
  const paddingRight = Number.parseFloat(window.getComputedStyle(body).paddingRight);

  body.style.paddingRight = `${(Number.isNaN(paddingRight) ? 0 : paddingRight) + gap}px`;
  // Keep the value as the body serializes it, so that unlock can tell whether other code changed it during the lock.
  body.setAttribute(PADDING_RIGHT_ATTR, body.style.paddingRight);
}
