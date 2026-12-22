/**
 * Data attribute key for storing scroll position
 */
export const SCROLL_POSITION_ATTR = 'data-simplikit-scroll-y';

/**
 * Data attribute key for storing the inline styles the lock overrides
 */
export const BODY_STYLE_ATTR = 'data-simplikit-body-style';

/**
 * Inline style properties the lock overrides.
 * `overflow` comes first so that its longhands, which keep a value set only on one axis, are applied after it.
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

export function applyScrollLockStyles(style: CSSStyleDeclaration, scrollY: number | string): void {
  style.overflow = 'hidden';
  style.position = 'fixed';
  style.top = `-${scrollY}px`;
  style.left = '0px';
  style.right = '0px';
  style.bottom = '0px';
}
