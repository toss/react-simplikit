import { useEffect, useRef } from 'react';

import { useDebouncedCallback } from '../useDebouncedCallback/useDebouncedCallback.ts';
import { useIntersectionObserver } from '../useIntersectionObserver/index.ts';
import { usePageVisibilityEffect } from '../usePageVisibilityEffect/index.ts';
import { usePreservedCallback } from '../usePreservedCallback/index.ts';

export type UseImpressionRefOptions = Partial<{
  onImpressionStart: () => void;
  onImpressionEnd: () => void;
  rootMargin: string;
  areaThreshold: number;
  timeThresholdMs: number;
}>;

/**
 * @description
 * `useImpressionRef` is a React hook that measures the time a specific DOM element is visible on the screen and executes callbacks when the element enters or exits the viewport.
 * It uses `IntersectionObserver` and the `Visibility API` to track the element's visibility.
 *
 * @template {HTMLElement} Element - The type of the element being tracked.
 * @param {UseImpressionRefOptions} options - Options for tracking the element's visibility.
 * @param {() => void} [options.onImpressionStart] - Callback function executed when the element enters the view
 * @param {() => void} [options.onImpressionEnd] - Callback function executed when the element exits the view
 * @param {number} [options.timeThresholdMs=0] - Minimum time the element must be visible (in milliseconds)
 * @param {number} [options.areaThreshold=0] - Minimum ratio of the element that must be visible (0 to 1)
 * @param {string} [options.rootMargin] - Margin to adjust the detection area
 *
 * @returns {(element: Element | null) => void} A function to set the element. Attach this function to the `ref` attribute, and the callbacks will be executed whenever the element's visibility changes.
 *
 * @example
 * import { useImpressionRef } from 'react-simplikit';
 *
 * function Component() {
 *   const ref = useImpressionRef<HTMLDivElement>({
 *     onImpressionStart: () => console.log('Element entered view'),
 *     onImpressionEnd: () => console.log('Element exited view'),
 *     timeThresholdMs: 1000,
 *     areaThreshold: 0.5,
 *   });
 *
 *   return <div ref={ref}>Track my visibility!</div>;
 * }
 */
export function useImpressionRef<Element extends HTMLElement>({
  onImpressionStart = () => {},
  onImpressionEnd = () => {},
  rootMargin,
  areaThreshold = 0,
  timeThresholdMs = 0,
}: UseImpressionRefOptions) {
  const impressionStartHandler = usePreservedCallback({ callback: onImpressionStart });
  const impressionEndHandler = usePreservedCallback({ callback: onImpressionEnd });

  const isIntersectingRef = useRef(false);
  // The last value handed to the debounced handler, which is not the same as the last one delivered.
  // The unmount effect below needs to know an end was requested even while it is still on the timer.
  const requestedImpressionRef = useRef(false);
  // Whether the last emitted event was a start. The debounce runs every settled call, including one that
  // lands back on the side already emitted (an element that leaves and returns before the end is delivered),
  // so a start is not emitted twice in a row. An element that was never impressed can still report `false`
  // (it starts outside the viewport, or the tab is hidden before it ever intersects), so an end needs a start.
  const hasImpressionStartedRef = useRef(false);
  const impressionEventHandler = useDebouncedCallback({
    debounceMs: timeThresholdMs,
    callback: (impressed: boolean) => {
      if (impressed === hasImpressionStartedRef.current) {
        return;
      }

      hasImpressionStartedRef.current = impressed;

      if (impressed) {
        impressionStartHandler();
        return;
      }

      impressionEndHandler();
    },
    leading: true,
  });

  const requestImpressionChange = (impressed: boolean) => {
    requestedImpressionRef.current = impressed;
    impressionEventHandler(impressed);
  };

  // The end event goes through a debounce, so a short impression can still be waiting on the timer when
  // the element unmounts (a row scrolling out of a virtualised list). `useDebounce` cancels pending calls
  // on unmount, which would drop the event, so emit it here instead.
  useEffect(
    function emitPendingImpressionEndOnUnmount() {
      return () => {
        if (hasImpressionStartedRef.current && !requestedImpressionRef.current) {
          hasImpressionStartedRef.current = false;
          impressionEndHandler();
        }
      };
    },
    [impressionEndHandler]
  );

  usePageVisibilityEffect({
    onChange: documentVisible => {
      if (!isIntersectingRef.current) {
        return;
      }

      requestImpressionChange(documentVisible === 'visible');
    },
  });

  return useIntersectionObserver<Element>({
    onIntersect: entry => {
      if (document.visibilityState === 'hidden') {
        return;
      }

      const currentRatio = entry.intersectionRatio;
      const isIntersecting = areaThreshold === 0 ? entry.isIntersecting : currentRatio >= areaThreshold;

      isIntersectingRef.current = isIntersecting;
      requestImpressionChange(isIntersecting);
    },
    rootMargin,
    threshold: areaThreshold,
  });
}
