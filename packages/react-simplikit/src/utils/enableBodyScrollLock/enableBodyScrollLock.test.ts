import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { disableBodyScrollLock } from '../disableBodyScrollLock/index.ts';

import { enableBodyScrollLock } from './enableBodyScrollLock.ts';

describe('enableBodyScrollLock', () => {
  const SCROLL_POSITION_ATTR = 'data-simplikit-scroll-y';
  const BODY_STYLE_ATTR = 'data-simplikit-body-style';

  beforeEach(() => {
    document.body.style.cssText = '';
    document.body.removeAttribute(SCROLL_POSITION_ATTR);
    document.body.removeAttribute(BODY_STYLE_ATTR);

    // Mock window.scrollY
    Object.defineProperty(window, 'scrollY', {
      writable: true,
      configurable: true,
      value: 0,
    });

    // Mock window.scrollTo
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should set body styles for scroll lock', () => {
    enableBodyScrollLock();

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.left).toBe('0px');
    expect(document.body.style.right).toBe('0px');
    expect(document.body.style.bottom).toBe('0px');
  });

  it('should save current scroll position', () => {
    Object.defineProperty(window, 'scrollY', { value: 500 });

    enableBodyScrollLock();

    expect(document.body.getAttribute(SCROLL_POSITION_ATTR)).toBe('500');
    expect(document.body.style.top).toBe('-500px');
  });

  it('should not apply lock twice (prevent duplicate calls)', () => {
    Object.defineProperty(window, 'scrollY', { value: 100 });
    enableBodyScrollLock();

    // Change scroll position and call again
    Object.defineProperty(window, 'scrollY', { value: 200 });
    enableBodyScrollLock();

    // Should still have the first scroll position
    expect(document.body.getAttribute(SCROLL_POSITION_ATTR)).toBe('100');
    expect(document.body.style.top).toBe('-100px');
  });

  it('should save the inline styles it overrides', () => {
    document.body.style.cssText = 'position: relative; top: 10px; color: red;';

    enableBodyScrollLock();

    const saved = document.createElement('div').style;
    saved.cssText = document.body.getAttribute(BODY_STYLE_ATTR) ?? '';
    expect(saved.position).toBe('relative');
    expect(saved.top).toBe('10px');
    expect(saved.color).toBe('');
  });

  it('should keep the first saved inline styles when called twice', () => {
    document.body.style.position = 'relative';
    enableBodyScrollLock();

    enableBodyScrollLock();
    disableBodyScrollLock();

    expect(document.body.style.position).toBe('relative');
  });

  describe('lock/unlock cycle', () => {
    it('should handle multiple lock/unlock cycles correctly', () => {
      Object.defineProperty(window, 'scrollY', { value: 100 });

      // First cycle
      enableBodyScrollLock();
      expect(document.body.style.position).toBe('fixed');
      disableBodyScrollLock();
      expect(document.body.style.position).toBe('');

      // Second cycle with different scroll position
      Object.defineProperty(window, 'scrollY', { value: 200 });
      enableBodyScrollLock();
      expect(document.body.getAttribute(SCROLL_POSITION_ATTR)).toBe('200');
      disableBodyScrollLock();
      expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 200, left: 0, behavior: 'instant' });
    });
  });

  describe('reserveScrollbarGap', () => {
    const PADDING_RIGHT_ATTR = 'data-simplikit-body-padding-right';

    function mockHtmlWidth({ before, after }: { before: number; after: number }) {
      vi.spyOn(document.documentElement, 'getBoundingClientRect').mockImplementation(
        () => ({ width: document.body.style.position === 'fixed' ? after : before }) as DOMRect
      );
    }

    beforeEach(() => {
      document.body.removeAttribute(PADDING_RIGHT_ATTR);
      mockHtmlWidth({ before: 985, after: 1000 });
    });

    it('should not touch padding-right by default', () => {
      enableBodyScrollLock();

      expect(document.body.style.paddingRight).toBe('');
      expect(document.body.getAttribute(PADDING_RIGHT_ATTR)).toBeNull();
    });

    it('should add the scrollbar width to padding-right', () => {
      enableBodyScrollLock({ reserveScrollbarGap: true });

      expect(document.body.style.paddingRight).toBe('15px');
      expect(document.body.getAttribute(PADDING_RIGHT_ATTR)).toBe('15px');
    });

    it('should add the scrollbar width to the padding the body already has', () => {
      document.body.style.paddingRight = '20px';

      enableBodyScrollLock({ reserveScrollbarGap: true });

      expect(document.body.style.paddingRight).toBe('35px');
    });

    it('should not change padding-right when the lock does not widen the html element', () => {
      // Overlay scrollbars, `overflow-y: scroll` or `scrollbar-gutter: stable` on the html element
      mockHtmlWidth({ before: 985, after: 985 });
      document.body.style.paddingRight = '20px';

      enableBodyScrollLock({ reserveScrollbarGap: true });

      expect(document.body.style.paddingRight).toBe('20px');
      expect(document.body.getAttribute(PADDING_RIGHT_ATTR)).toBeNull();
    });

    it('should not reserve a gap for an element wider than the mobile viewport', () => {
      // `innerWidth` follows the wide element, but the html element keeps the viewport width
      Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 900 });
      mockHtmlWidth({ before: 390, after: 390 });

      enableBodyScrollLock({ reserveScrollbarGap: true });

      expect(document.body.style.paddingRight).toBe('');
    });

    it('should treat a padding that cannot be parsed as 0', () => {
      vi.spyOn(window, 'getComputedStyle').mockReturnValue({ paddingRight: '' } as CSSStyleDeclaration);

      enableBodyScrollLock({ reserveScrollbarGap: true });

      expect(document.body.style.paddingRight).toBe('15px');
    });

    it('should restore padding-right on unlock', () => {
      document.body.style.paddingRight = '20px';

      enableBodyScrollLock({ reserveScrollbarGap: true });
      disableBodyScrollLock();

      expect(document.body.style.paddingRight).toBe('20px');
      expect(document.body.getAttribute(PADDING_RIGHT_ATTR)).toBeNull();
    });

    it('should remove padding-right on unlock when the body had none', () => {
      enableBodyScrollLock({ reserveScrollbarGap: true });
      disableBodyScrollLock();

      expect(document.body.style.paddingRight).toBe('');
    });

    it('should keep a padding-right changed during the lock', () => {
      enableBodyScrollLock({ reserveScrollbarGap: true });
      document.body.style.paddingRight = '40px';
      disableBodyScrollLock();

      expect(document.body.style.paddingRight).toBe('40px');
    });

    it('should leave padding-right alone on unlock when the gap was not reserved', () => {
      enableBodyScrollLock();
      document.body.style.paddingRight = '40px';
      disableBodyScrollLock();

      expect(document.body.style.paddingRight).toBe('40px');
    });
  });

  describe('edge cases', () => {
    it('should handle zero scroll position', () => {
      Object.defineProperty(window, 'scrollY', { value: 0 });

      enableBodyScrollLock();

      // Note: `-0px` and `0px` are functionally equivalent
      expect(['0px', '-0px']).toContain(document.body.style.top);
      expect(document.body.getAttribute(SCROLL_POSITION_ATTR)).toBe('0');
    });

    it('should handle large scroll position', () => {
      Object.defineProperty(window, 'scrollY', { value: 999999 });

      enableBodyScrollLock();

      expect(document.body.style.top).toBe('-999999px');
      expect(document.body.getAttribute(SCROLL_POSITION_ATTR)).toBe('999999');
    });
  });
});
