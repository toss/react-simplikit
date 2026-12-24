import { useEffect, useRef } from 'react';

import { usePreservedCallback } from '../usePreservedCallback/index.ts';

type OneOrMore<T> = T | T[];

/**
 * @description
 * `useOutsideClickEffect` is a React hook that triggers a callback when a click event occurs outside the specified container(s).
 * It is useful for closing modals, dropdowns, tooltips, and other UI components when clicking outside.
 * To treat several elements as inside without keeping each of them in state, use [`useOutsideClickRef`](/hooks/useOutsideClickRef), which returns one ref to attach to all of them.
 *
 * @param {HTMLElement | (HTMLElement | null)[] | null} container - A single HTML element, an array of HTML elements or `null` values, or `null`.
 *   `null` entries are ignored. If no HTML elements remain, `onOutsideClick` is not executed.
 * @param {Object} options - The options object.
 * @param {() => void} options.onOutsideClick - A function that is executed when clicking outside the specified container(s).
 *
 * @example
 * import { useOutsideClickEffect } from 'react-simplikit';
 * import { useState } from 'react';
 *
 * function Example() {
 *   const [wrapperEl, setWrapperEl] = useState<HTMLDivElement | null>(null);
 *
 *   useOutsideClickEffect(wrapperEl, {
 *     onOutsideClick: () => {
 *       console.log('Outside clicked!');
 *     },
 *   });
 *
 *   return <div ref={setWrapperEl}>Content</div>;
 * }
 */
export function useOutsideClickEffect(
  container: OneOrMore<HTMLElement | null>,
  { onOutsideClick }: { onOutsideClick: () => void }
) {
  const containers = useRef<HTMLElement[]>([]);
  const isActive = useRef(true);

  const handleOutsideClick = usePreservedCallback({
    callback: ({ target }: MouseEvent) => {
      if (!isActive.current) {
        return;
      }

      if (target === null) {
        return;
      }

      if (containers.current.length === 0) {
        return;
      }

      onOutsideClick();
    },
  });

  useEffect(
    function updateContainers() {
      const nextContainers = [container].flat(1).filter(item => item != null);

      // React can run this effect while the click that rendered a container (e.g. the one that opened a popup)
      // is still on its way to `document`. Ignore clicks until that dispatch is over, so the same click is not
      // treated as an outside click.
      if (nextContainers.some(item => !containers.current.includes(item))) {
        isActive.current = false;
      }

      containers.current = nextContainers;

      if (isActive.current) {
        return;
      }

      const timeoutId = setTimeout(() => {
        isActive.current = true;
      }, 0);

      return () => {
        clearTimeout(timeoutId);
      };
    },
    [container]
  );

  useEffect(
    function listenToDocumentClick() {
      const outsideClicks = new WeakSet<MouseEvent>();

      // Decide in the capture phase, before a click handler can remove the clicked element or its container.
      // Only marked clicks count as outside, so a click that passed before this listener was added is ignored.
      // Call back in the bubble phase, so `onClick` still runs first and `stopPropagation()` still applies.
      function markOutsideClick(event: MouseEvent) {
        const path = event.composedPath();

        if (!containers.current.some(item => path.includes(item))) {
          outsideClicks.add(event);
        }
      }

      function handleClick(event: MouseEvent) {
        if (outsideClicks.has(event)) {
          handleOutsideClick(event);
        }
      }

      document.addEventListener('click', markOutsideClick, { capture: true });
      document.addEventListener('click', handleClick);

      return () => {
        document.removeEventListener('click', markOutsideClick, { capture: true });
        document.removeEventListener('click', handleClick);
      };
    },
    [handleOutsideClick]
  );
}
