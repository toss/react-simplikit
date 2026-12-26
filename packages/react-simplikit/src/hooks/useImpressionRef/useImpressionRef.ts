import { useCallback, useEffect, useRef } from 'react';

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
 * @param {number} [options.timeThresholdMs=0] - Minimum time the element must stay visible without interruption before `onImpressionStart` is called (in milliseconds)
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

  const elementRef = useRef<Element | null>(null);
  // Whether the last emitted event was a start. An element that was never impressed can still report `false`
  // (it starts outside the viewport, or the tab is hidden before it ever intersects), so an end needs a start.
  const hasImpressionStartedRef = useRef(false);
  const impressionStartTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const startImpression = () => {
    hasImpressionStartedRef.current = true;
    impressionStartHandler();
  };

  const handleElementShown = () => {
    if (hasImpressionStartedRef.current || impressionStartTimerRef.current !== undefined) {
      return;
    }

    if (timeThresholdMs === 0) {
      startImpression();
      return;
    }

    impressionStartTimerRef.current = setTimeout(() => {
      impressionStartTimerRef.current = undefined;
      startImpression();
    }, timeThresholdMs);
  };

  const handleElementHidden = () => {
    clearTimeout(impressionStartTimerRef.current);
    impressionStartTimerRef.current = undefined;

    if (!hasImpressionStartedRef.current) {
      return;
    }

    hasImpressionStartedRef.current = false;
    impressionEndHandler();
  };

  useEffect(function cancelImpressionStartOnUnmount() {
    return () => {
      clearTimeout(impressionStartTimerRef.current);
      impressionStartTimerRef.current = undefined;
    };
  }, []);

  const observeElement = useIntersectionObserver<Element>({
    onIntersect: entry => {
      if (document.visibilityState === 'hidden') {
        return;
      }

      const currentRatio = Math.fround(entry.intersectionRatio);
      const isIntersecting = areaThreshold === 0 ? entry.isIntersecting : currentRatio >= Math.fround(areaThreshold);

      if (isIntersecting) {
        handleElementShown();
        return;
      }

      handleElementHidden();
    },
    rootMargin,
    threshold: areaThreshold,
  });

  usePageVisibilityEffect({
    onChange: documentVisible => {
      if (documentVisible === 'visible') {
        observeElement(elementRef.current);
        return;
      }

      handleElementHidden();
    },
  });

  return useCallback(
    (element: Element | null) => {
      elementRef.current = element;
      observeElement(element);
    },
    [observeElement]
  );
}
