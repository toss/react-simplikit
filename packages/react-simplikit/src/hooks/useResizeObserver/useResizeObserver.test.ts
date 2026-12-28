import { createElement, StrictMode } from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useResizeObserver, type UseResizeObserverOptions } from './useResizeObserver.ts';

class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();

  constructor(public callback: ResizeObserverCallback) {
    MockResizeObserver.instances.push(this);
  }

  trigger(entries: ResizeObserverEntry[]) {
    this.callback(entries, this as unknown as ResizeObserver);
  }
}

type Props = { onResize: (entry: ResizeObserverEntry) => void; box?: ResizeObserverBoxOptions; mounted?: boolean };

function Component({ onResize, box, mounted = true }: Props) {
  const ref = useResizeObserver<HTMLDivElement>({ onResize, box });
  return mounted ? createElement('div', { ref }) : null;
}

function countActiveObservations() {
  return MockResizeObserver.instances.reduce(
    (count, observer) => count + observer.observe.mock.calls.length - observer.unobserve.mock.calls.length,
    0
  );
}

function createEntry(width: number) {
  return { contentRect: { width } } as unknown as ResizeObserverEntry;
}

describe('useResizeObserver', () => {
  beforeEach(() => {
    MockResizeObserver.instances = [];
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('observes the element with the given box', () => {
    const { container } = render(createElement(Component, { onResize: vi.fn(), box: 'border-box' }));

    expect(MockResizeObserver.instances).toHaveLength(1);
    expect(MockResizeObserver.instances[0].observe).toHaveBeenCalledWith(container.firstElementChild, {
      box: 'border-box',
    });
  });

  it('keeps a single observation in StrictMode and releases it on unmount', () => {
    const { unmount } = render(createElement(StrictMode, null, createElement(Component, { onResize: vi.fn() })));

    expect(countActiveObservations()).toBe(1);

    unmount();
    expect(countActiveObservations()).toBe(0);
  });

  it('calls onResize with the latest entry of a batch', () => {
    const onResize = vi.fn();
    render(createElement(Component, { onResize }));
    const first = createEntry(100);
    const last = createEntry(200);

    MockResizeObserver.instances[0].trigger([first, last]);

    expect(onResize).toHaveBeenCalledTimes(1);
    expect(onResize).toHaveBeenCalledWith(last);
  });

  it('calls the latest onResize without re-observing', () => {
    const initial = vi.fn();
    const updated = vi.fn();
    const { rerender } = render(createElement(Component, { onResize: initial }));

    rerender(createElement(Component, { onResize: updated }));
    const entry = createEntry(100);
    MockResizeObserver.instances[0].trigger([entry]);

    expect(MockResizeObserver.instances).toHaveLength(1);
    expect(MockResizeObserver.instances[0].observe).toHaveBeenCalledTimes(1);
    expect(updated).toHaveBeenCalledWith(entry);
    expect(initial).not.toHaveBeenCalled();
  });

  it('re-observes the element when box changes', () => {
    const onResize = vi.fn();
    const { container, rerender } = render(createElement(Component, { onResize, box: 'content-box' }));
    const element = container.firstElementChild;
    const [observer] = MockResizeObserver.instances;

    rerender(createElement(Component, { onResize, box: 'border-box' }));

    expect(MockResizeObserver.instances).toHaveLength(1);
    expect(observer.unobserve).toHaveBeenCalledWith(element);
    expect(observer.observe).toHaveBeenLastCalledWith(element, { box: 'border-box' });
  });

  it('falls back to the default box when the browser rejects the given box', () => {
    class RejectingResizeObserver extends MockResizeObserver {
      override observe = vi.fn().mockImplementationOnce(() => {
        throw new TypeError('invalid box');
      });
    }
    vi.stubGlobal('ResizeObserver', RejectingResizeObserver);
    const onResize = vi.fn();

    const { container } = render(createElement(Component, { onResize, box: 'device-pixel-content-box' }));
    const [observer] = MockResizeObserver.instances;

    expect(observer.observe).toHaveBeenCalledTimes(2);
    expect(observer.observe).toHaveBeenLastCalledWith(container.firstElementChild);

    const entry = createEntry(100);
    observer.trigger([entry]);
    expect(onResize).toHaveBeenCalledWith(entry);
  });

  it('unobserves the element when it is removed and when the component unmounts', () => {
    const onResize = vi.fn();
    const { container, rerender, unmount } = render(createElement(Component, { onResize }));
    const element = container.firstElementChild;
    const [observer] = MockResizeObserver.instances;

    rerender(createElement(Component, { onResize, mounted: false }));
    expect(observer.unobserve).toHaveBeenCalledTimes(1);
    expect(observer.unobserve).toHaveBeenCalledWith(element);

    rerender(createElement(Component, { onResize }));
    const nextElement = container.firstElementChild;
    expect(nextElement).not.toBe(element);
    expect(observer.observe).toHaveBeenCalledTimes(2);
    expect(observer.observe).toHaveBeenLastCalledWith(nextElement, { box: undefined });

    unmount();
    expect(observer.unobserve).toHaveBeenCalledTimes(2);
    expect(observer.unobserve).toHaveBeenLastCalledWith(nextElement);
  });

  it('hydrates server HTML without a recoverable error and observes on the client', () => {
    const { result, onRecoverableError } = renderHookSSR.hydrated(() =>
      useResizeObserver<HTMLDivElement>({ onResize: vi.fn() })
    );
    const element = document.createElement('div');

    act(() => {
      result.current(element);
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(MockResizeObserver.instances).toHaveLength(1);
    expect(MockResizeObserver.instances[0].observe).toHaveBeenCalledWith(element, { box: undefined });
  });

  it('renders and unmounts without throwing when ResizeObserver is not supported', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const onResize = vi.fn();

    const { container, unmount } = render(createElement(Component, { onResize }));

    expect(container.firstElementChild).not.toBeNull();
    expect(() => unmount()).not.toThrow();
    expect(onResize).not.toHaveBeenCalled();
  });

  it('exposes the options and ref callback types', () => {
    expectTypeOf<UseResizeObserverOptions>()
      .toHaveProperty('onResize')
      .toEqualTypeOf<(entry: ResizeObserverEntry) => void>();
    expectTypeOf<UseResizeObserverOptions>()
      .toHaveProperty('box')
      .toEqualTypeOf<ResizeObserverBoxOptions | undefined>();
    expectTypeOf(useResizeObserver<HTMLDivElement>)
      .parameter(0)
      .toEqualTypeOf<UseResizeObserverOptions>();
    expectTypeOf(useResizeObserver<HTMLDivElement>).returns.toEqualTypeOf<(element: HTMLDivElement | null) => void>();
  });
});
