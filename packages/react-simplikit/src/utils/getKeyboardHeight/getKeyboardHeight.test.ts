import { afterEach, describe, expect, it, vi } from 'vitest';

import { getKeyboardHeight } from './getKeyboardHeight.ts';

describe('getKeyboardHeight', () => {
  const originalVisualViewport = window.visualViewport;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'visualViewport', {
      value: originalVisualViewport,
      writable: true,
      configurable: true,
    });
  });

  it('should return 0 when visualViewport is not available', () => {
    Object.defineProperty(window, 'visualViewport', {
      value: null,
      writable: true,
      configurable: true,
    });

    expect(getKeyboardHeight()).toBe(0);
  });

  it('should return keyboard height when keyboard is visible', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);

    Object.defineProperty(window, 'visualViewport', {
      value: {
        height: 500,
        offsetTop: 0,
      },
      writable: true,
      configurable: true,
    });

    expect(getKeyboardHeight()).toBe(300);
  });

  it('should account for offsetTop in iOS behavior', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);

    Object.defineProperty(window, 'visualViewport', {
      value: {
        height: 450,
        offsetTop: 50,
      },
      writable: true,
      configurable: true,
    });

    expect(getKeyboardHeight()).toBe(300);
  });

  it('should return 0 when keyboard is not visible', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);

    Object.defineProperty(window, 'visualViewport', {
      value: {
        height: 800,
        offsetTop: 0,
      },
      writable: true,
      configurable: true,
    });

    expect(getKeyboardHeight()).toBe(0);
  });

  it('should return 0 when calculated height is negative', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);

    Object.defineProperty(window, 'visualViewport', {
      value: {
        height: 900,
        offsetTop: 0,
      },
      writable: true,
      configurable: true,
    });

    expect(getKeyboardHeight()).toBe(0);
  });

  // Measured in Chrome 2x pinch zoom (390x844) and in iOS 26.5 Simulator Safari (iPhone 17).
  it.each([
    {
      name: 'Chrome, panned to the middle',
      inner: 844,
      client: 844,
      height: 422.0001525878906,
      offsetTop: 211,
      scale: 1.9999994039535522,
    },
    {
      name: 'Chrome, panned to the top',
      inner: 844,
      client: 844,
      height: 422.0001525878906,
      offsetTop: 0,
      scale: 1.9999994039535522,
    },
    { name: 'iOS Safari', inner: 625, client: 714, height: 625, offsetTop: 0, scale: 1.14179 },
  ])('should return 0 when pinch-zoomed without a keyboard: $name', ({ inner, client, height, offsetTop, scale }) => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(inner);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(client);

    Object.defineProperty(window, 'visualViewport', {
      value: { height, offsetTop, scale },
      writable: true,
      configurable: true,
    });

    expect(getKeyboardHeight()).toBe(0);
  });

  it('should keep the keyboard height when iOS Safari zooms into a focused input', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(625);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(714);

    Object.defineProperty(window, 'visualViewport', {
      value: { height: 330.172, offsetTop: 0, scale: 1.14179 },
      writable: true,
      configurable: true,
    });

    expect(getKeyboardHeight()).toBeCloseTo(294.828);
  });
});
