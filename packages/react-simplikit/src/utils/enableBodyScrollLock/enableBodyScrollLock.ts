import {
  applyScrollLockStyles,
  BODY_STYLE_ATTR,
  LOCKED_STYLE_PROPERTIES,
  SCROLL_POSITION_ATTR,
} from '../../_internal/bodyScrollLock.ts';
import { isServer } from '../isServer/index.ts';

/**
 * @description
 * `enableBodyScrollLock` is a utility function that locks the body scroll.
 * It prevents the body from scrolling by applying fixed positioning.
 * This is useful when opening modals, drawers, or other overlay components.
 *
 * Safe to call in SSR environment (no-op on server).
 * Calling multiple times has no effect until unlocked.
 *
 * @example
 * // When modal opens
 * enableBodyScrollLock();
 *
 * // When modal closes
 * disableBodyScrollLock();
 */
export function enableBodyScrollLock(): void {
  if (isServer()) {
    return;
  }

  if (isBodyScrollLocked()) {
    return;
  }

  const scrollY = window.scrollY;
  saveScrollPosition(scrollY);
  saveBodyStyles();
  applyScrollLockStyles(document.body.style, scrollY);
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

  for (const property of LOCKED_STYLE_PROPERTIES) {
    saved.setProperty(property, body.style.getPropertyValue(property), body.style.getPropertyPriority(property));
  }

  body.setAttribute(BODY_STYLE_ATTR, saved.cssText);
}
