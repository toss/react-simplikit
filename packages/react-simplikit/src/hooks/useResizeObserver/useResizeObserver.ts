import { useMemo } from 'react';

import { usePreservedCallback } from '../usePreservedCallback/index.ts';
import { useRefEffect } from '../useRefEffect/index.ts';

export type UseResizeObserverOptions = ResizeObserverOptions & {
  onResize: (entry: ResizeObserverEntry) => void;
};

/**
 * @description
 * `useResizeObserver` is a React hook that detects size changes of a specific DOM element.
 * It uses the `ResizeObserver` API to execute a callback whenever the size of the element changes.
 * The browser also reports the size once when observation starts, so the callback runs right after the element is attached.
 *
 * @template {HTMLElement} Element - The type of the element being observed.
 * @param {Object} options - The options object.
 * @param {(entry: ResizeObserverEntry) => void} options.onResize - A callback function that is executed when the size of the element changes.
 *   You can read `entry.contentRect`, `entry.borderBoxSize` or `entry.contentBoxSize` to get the new size.
 * @param {'content-box' | 'border-box' | 'device-pixel-content-box'} [options.box] - The box model whose size changes are observed. The browser uses `'content-box'` when omitted.
 *   In a browser that does not support the given value, the element is observed with `'content-box'` instead.
 *
 * @returns {(element: Element | null) => void} A function to set the element. Attach this function to the `ref` attribute, and `onResize` will be executed whenever the element's size changes.
 *
 * @example
 * import { useState } from 'react';
 * import { useResizeObserver } from 'react-simplikit';
 *
 * function Component() {
 *   const [width, setWidth] = useState(0);
 *   const ref = useResizeObserver<HTMLDivElement>({
 *     onResize: entry => {
 *       setWidth(entry.contentRect.width);
 *     },
 *   });
 *
 *   return <div ref={ref}>Width: {width}px</div>;
 * }
 */
export function useResizeObserver<Element extends HTMLElement>({
  onResize,
  box,
}: UseResizeObserverOptions): (element: Element | null) => void {
  const preservedCallback = usePreservedCallback({ callback: onResize });

  const observer = useMemo(() => {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    return new ResizeObserver(entries => {
      preservedCallback(entries[entries.length - 1]);
    });
  }, [preservedCallback]);

  return useRefEffect<Element>(
    element => {
      try {
        observer?.observe(element, { box });
      } catch {
        // `observe` throws a TypeError for a `box` value the browser does not know.
        observer?.observe(element);
      }

      return () => {
        observer?.unobserve(element);
      };
    },
    [observer, box]
  );
}
