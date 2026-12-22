/* eslint-disable @typescript-eslint/no-explicit-any */
import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useImpressionRef, UseImpressionRefOptions } from './useImpressionRef.ts';

const mockInstances: any[] = [];

class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();

  constructor(
    public callback: IntersectionObserverCallback,
    public options?: IntersectionObserverInit
  ) {
    mockInstances.push(this);
  }
}

global.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;

describe('useImpressionRef', () => {
  const mockOnImpressionStart = vi.fn();
  const mockOnImpressionEnd = vi.fn();

  const defaultOptions: UseImpressionRefOptions = {
    onImpressionStart: mockOnImpressionStart,
    onImpressionEnd: mockOnImpressionEnd,
    timeThresholdMs: 100,
    rootMargin: '0px',
    areaThreshold: 0.5,
  };

  const originalVisibilityState = document.visibilityState;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mockInstances.length = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', { value: originalVisibilityState, writable: true });
  });

  const setup = async (options = defaultOptions) => {
    const { result, unmount } = renderHookSSR(() => useImpressionRef(options));
    const mockElement = document.createElement('div');
    await act(async () => result.current(mockElement));
    return { result, unmount, observerCallback: mockInstances[0].callback };
  };

  it('is safe on server side rendering', () => {
    renderHookSSR.serverOnly(() => useImpressionRef({}));
  });

  it('should call onImpressionStart when element becomes visible', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });

  it('should call onImpressionEnd when element goes out of view', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.runAllTimers();
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
    expect(mockOnImpressionEnd).toHaveBeenCalledTimes(1);
  });

  it('should not call onImpressionStart before the element has been visible for timeThresholdMs', async () => {
    const { observerCallback } = await setup();

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(99);
    });

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
  });

  it('should call onImpressionStart once the element has been visible for timeThresholdMs', async () => {
    const { observerCallback } = await setup();

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(100);
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
  });

  it('should call onImpressionStart immediately when timeThresholdMs is 0', async () => {
    const { observerCallback } = await setup({ ...defaultOptions, timeThresholdMs: 0 });

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
  });

  it('should not call any handler when the element leaves before timeThresholdMs', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(50);
    });

    await act(async () => {
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });

  it('should not restart the wait when the observer reports intersecting again before timeThresholdMs', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(50);
    });

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.8 }], null);
      vi.advanceTimersByTime(50);
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
  });

  it('should call onImpressionEnd as soon as the element leaves after the impression started', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(100);
    });

    await act(async () => {
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
    });

    expect(mockOnImpressionEnd).toHaveBeenCalledTimes(1);
  });

  it('should call onImpressionStart once when the observer reports intersecting twice in a row', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.8 }], null);
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
  });

  it('should call onImpressionStart when the ratio equals areaThreshold in single precision', async () => {
    const { observerCallback } = await setup({ ...defaultOptions, areaThreshold: 0.7 });

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: Math.fround(0.7) }], null);
      vi.advanceTimersByTime(100);
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
  });

  it('should not call onImpressionStart when the ratio is below areaThreshold', async () => {
    const { observerCallback } = await setup({ ...defaultOptions, areaThreshold: 0.7 });

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.69 }], null);
      vi.advanceTimersByTime(100);
    });

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
  });

  it('should handle default options without errors', async () => {
    const { observerCallback } = await setup({});
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.runAllTimers();
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });

  it('should not call handlers when document is hidden', async () => {
    const { observerCallback } = await setup();
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });

  it('should handle visibility change to hidden', async () => {
    const { observerCallback } = await setup();

    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.runAllTimers();
    });

    expect(mockOnImpressionEnd).toHaveBeenCalledTimes(1);
  });

  it('should start a new impression once the tab is visible again', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(100);
    });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    mockInstances[0].observe.mockImplementationOnce(() =>
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null)
    );

    Object.defineProperty(document, 'visibilityState', { value: 'visible', writable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(100);
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(2);
  });

  it('should start an impression once the tab is visible again if the element entered while it was hidden', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
      vi.advanceTimersByTime(100);
    });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
    });
    mockInstances[0].observe.mockImplementationOnce(() =>
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null)
    );

    Object.defineProperty(document, 'visibilityState', { value: 'visible', writable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(100);
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
  });

  it('should not start a new impression once the tab is visible again if the element left while it was hidden', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(100);
    });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
    });
    mockInstances[0].observe.mockImplementationOnce(() =>
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null)
    );

    Object.defineProperty(document, 'visibilityState', { value: 'visible', writable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(100);
    });

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
  });

  it('should not call any handler on returning to the tab if the element left without a report while it was hidden', async () => {
    const { observerCallback } = await setup({ ...defaultOptions, timeThresholdMs: 0 });
    await act(async () => observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null));
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    mockInstances[0].observe.mockImplementationOnce(() =>
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null)
    );

    Object.defineProperty(document, 'visibilityState', { value: 'visible', writable: true });
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
    expect(mockOnImpressionEnd).toHaveBeenCalledTimes(1);
  });

  it('should not call handlers if element is not intersecting on visibility change', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
      vi.runAllTimers();
    });

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));

    Object.defineProperty(document, 'visibilityState', { value: 'visible', writable: true });
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });

  it('should not call onImpressionStart after unmounting before timeThresholdMs', async () => {
    const { observerCallback, unmount } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
    });

    unmount();
    vi.runAllTimers();

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
  });

  it('should not call onImpressionEnd twice when unmounting after it has already fired', async () => {
    const { observerCallback, unmount } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(100);
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
    });

    expect(mockOnImpressionEnd).toHaveBeenCalledTimes(1);

    unmount();

    expect(mockOnImpressionEnd).toHaveBeenCalledTimes(1);
  });

  it('should not call onImpressionEnd on unmount while still intersecting', async () => {
    const { observerCallback, unmount } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.runAllTimers();
    });

    unmount();

    expect(mockOnImpressionStart).toHaveBeenCalledTimes(1);
    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });

  it('should not call onImpressionEnd on unmount if the element was never impressed', async () => {
    const { observerCallback, unmount } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: false, intersectionRatio: 0 }], null);
      vi.runAllTimers();
    });

    unmount();

    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });

  it('should not call any handler when the tab is hidden before timeThresholdMs', async () => {
    const { observerCallback } = await setup();
    await act(async () => {
      observerCallback([{ isIntersecting: true, intersectionRatio: 0.6 }], null);
      vi.advanceTimersByTime(50);
    });

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', writable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.runAllTimers();
    });

    expect(mockOnImpressionStart).not.toHaveBeenCalled();
    expect(mockOnImpressionEnd).not.toHaveBeenCalled();
  });
});
