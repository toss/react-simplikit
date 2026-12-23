import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { disableBodyScrollLock } from '../../utils/disableBodyScrollLock/index.ts';

import { useBodyScrollLock } from './useBodyScrollLock.ts';

describe('useBodyScrollLock', () => {
  beforeEach(() => {
    // Reset body styles
    document.body.style.cssText = '';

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

  it('should lock body scroll on mount', () => {
    renderHook(() => useBodyScrollLock());

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.position).toBe('fixed');
    // jsdom normalizes '0' to '0px'
    expect(['0', '0px']).toContain(document.body.style.left);
    expect(['0', '0px']).toContain(document.body.style.right);
  });

  it('should preserve scroll position with negative top', () => {
    Object.defineProperty(window, 'scrollY', { value: 500 });

    renderHook(() => useBodyScrollLock());

    expect(document.body.style.top).toBe('-500px');
  });

  it('should unlock body scroll on unmount', () => {
    const { unmount } = renderHook(() => useBodyScrollLock());

    expect(document.body.style.position).toBe('fixed');

    unmount();

    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.position).toBe('');
    expect(document.body.style.top).toBe('');
    expect(document.body.style.left).toBe('');
    expect(document.body.style.right).toBe('');
  });

  it('should restore scroll position on unmount', () => {
    Object.defineProperty(window, 'scrollY', { value: 300 });

    const { unmount } = renderHook(() => useBodyScrollLock());
    unmount();

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 300, left: 0, behavior: 'instant' });
  });

  it('should handle multiple mount/unmount cycles', () => {
    // First cycle
    Object.defineProperty(window, 'scrollY', { value: 100 });
    const { unmount: unmount1 } = renderHook(() => useBodyScrollLock());
    expect(document.body.style.top).toBe('-100px');
    unmount1();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 100, left: 0, behavior: 'instant' });

    // Second cycle with different scroll position
    Object.defineProperty(window, 'scrollY', { value: 200 });
    const { unmount: unmount2 } = renderHook(() => useBodyScrollLock());
    expect(document.body.style.top).toBe('-200px');
    unmount2();
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 200, left: 0, behavior: 'instant' });
  });

  it('should restore inline styles the body had before mount', () => {
    document.body.style.cssText = 'overflow-y: scroll; position: relative;';

    const { unmount } = renderHook(() => useBodyScrollLock());
    unmount();

    expect(document.body.style.overflowY).toBe('scroll');
    expect(document.body.style.position).toBe('relative');
  });

  it('should keep the body locked until the last overlapping hook unmounts', () => {
    Object.defineProperty(window, 'scrollY', { value: 300 });

    const outer = renderHook(() => useBodyScrollLock());
    const inner = renderHook(() => useBodyScrollLock());
    inner.unmount();

    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.top).toBe('-300px');
    expect(window.scrollTo).not.toHaveBeenCalled();

    outer.unmount();

    expect(document.body.style.position).toBe('');
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 300, left: 0, behavior: 'instant' });
  });

  it('should keep the body locked when the first hook unmounts before the second', () => {
    const first = renderHook(() => useBodyScrollLock());
    const second = renderHook(() => useBodyScrollLock());
    first.unmount();

    expect(document.body.style.position).toBe('fixed');

    second.unmount();

    expect(document.body.style.position).toBe('');
  });

  it('should not leave the lock count behind after the last unmount', () => {
    const first = renderHook(() => useBodyScrollLock());
    const second = renderHook(() => useBodyScrollLock());

    expect(document.body.getAttribute('data-simplikit-scroll-lock-count')).toBe('2');

    second.unmount();
    first.unmount();

    expect(document.body.hasAttribute('data-simplikit-scroll-lock-count')).toBe(false);
  });

  it('should lock again when another hook mounts after a direct disableBodyScrollLock call', () => {
    const first = renderHook(() => useBodyScrollLock());
    disableBodyScrollLock();

    expect(document.body.style.position).toBe('');

    const second = renderHook(() => useBodyScrollLock());

    expect(document.body.style.position).toBe('fixed');

    second.unmount();
    first.unmount();

    expect(document.body.style.position).toBe('');
  });

  it('should treat an invalid lock count as no lock', () => {
    document.body.setAttribute('data-simplikit-scroll-lock-count', 'invalid');

    const first = renderHook(() => useBodyScrollLock());
    const second = renderHook(() => useBodyScrollLock());

    expect(document.body.getAttribute('data-simplikit-scroll-lock-count')).toBe('2');

    first.unmount();

    expect(document.body.style.position).toBe('fixed');

    second.unmount();

    expect(document.body.style.position).toBe('');
  });

  it('should not lock while enabled is false', () => {
    const { unmount } = renderHook(() => useBodyScrollLock({ enabled: false }));

    expect(document.body.style.position).toBe('');
    expect(document.body.hasAttribute('data-simplikit-scroll-lock-count')).toBe(false);

    unmount();

    expect(document.body.style.position).toBe('');
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('should lock when enabled turns true and release when it turns false', () => {
    Object.defineProperty(window, 'scrollY', { value: 300 });

    const { rerender, unmount } = renderHook(({ enabled }) => useBodyScrollLock({ enabled }), {
      initialProps: { enabled: false },
    });

    rerender({ enabled: true });

    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.top).toBe('-300px');

    rerender({ enabled: false });

    expect(document.body.style.position).toBe('');
    expect(document.body.hasAttribute('data-simplikit-scroll-lock-count')).toBe(false);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 300, left: 0, behavior: 'instant' });

    unmount();

    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });

  it('should lock again at the current scroll position when enabled turns true again', () => {
    Object.defineProperty(window, 'scrollY', { value: 100 });

    const { rerender } = renderHook(({ enabled }) => useBodyScrollLock({ enabled }), {
      initialProps: { enabled: true },
    });

    rerender({ enabled: false });
    Object.defineProperty(window, 'scrollY', { value: 500 });
    rerender({ enabled: true });

    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.top).toBe('-500px');

    rerender({ enabled: false });

    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 500, left: 0, behavior: 'instant' });
  });

  it('should release only its own lock when enabled turns false while another hook holds the lock', () => {
    const other = renderHook(() => useBodyScrollLock());
    const { rerender, unmount } = renderHook(({ enabled }) => useBodyScrollLock({ enabled }), {
      initialProps: { enabled: true },
    });

    rerender({ enabled: false });

    expect(document.body.style.position).toBe('fixed');
    expect(document.body.getAttribute('data-simplikit-scroll-lock-count')).toBe('1');

    unmount();

    expect(document.body.style.position).toBe('fixed');
    expect(document.body.getAttribute('data-simplikit-scroll-lock-count')).toBe('1');

    other.unmount();

    expect(document.body.style.position).toBe('');
    expect(document.body.hasAttribute('data-simplikit-scroll-lock-count')).toBe(false);
  });

  describe('reserveScrollbarGap', () => {
    beforeEach(() => {
      vi.spyOn(document.documentElement, 'getBoundingClientRect').mockImplementation(
        () => ({ width: document.body.style.position === 'fixed' ? 1000 : 985 }) as DOMRect
      );
    });

    it('should not reserve the scrollbar gap by default', () => {
      renderHook(() => useBodyScrollLock());

      expect(document.body.style.paddingRight).toBe('');
    });

    it('should reserve the scrollbar gap while mounted and restore it on unmount', () => {
      document.body.style.paddingRight = '20px';

      const { unmount } = renderHook(() => useBodyScrollLock({ reserveScrollbarGap: true }));

      expect(document.body.style.paddingRight).toBe('35px');

      unmount();

      expect(document.body.style.paddingRight).toBe('20px');
    });

    it('should apply the option again when it changes', () => {
      const { rerender } = renderHook(({ reserve }) => useBodyScrollLock({ reserveScrollbarGap: reserve }), {
        initialProps: { reserve: false },
      });

      expect(document.body.style.paddingRight).toBe('');

      rerender({ reserve: true });

      expect(document.body.style.paddingRight).toBe('15px');
    });
  });
});
