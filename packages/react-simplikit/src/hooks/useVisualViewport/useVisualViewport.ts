import { startTransition, useCallback, useEffect, useState } from 'react';

type VisualViewportState = {
  /** Viewport width (px) */
  width: number;
  /** Viewport height (px) */
  height: number;
  /**
   * Viewport left offset (px) from the layout viewport
   *
   * Typically 0 unless horizontal scrolling or panning occurs
   */
  offsetLeft: number;
  /**
   * Viewport top offset (px) from the layout viewport
   *
   * 0 or positive. It grows when the visual viewport scrolls down inside the layout viewport,
   * as iOS does to keep a focused input above the keyboard. On Android it typically remains 0
   *
   * It is not the keyboard height. Use `useKeyboardHeight` for that
   */
  offsetTop: number;
  /**
   * Pinch-zoom scaling factor
   *
   * - 1.0 = no zoom (default)
   * - > 1.0 = zoomed in
   * - < 1.0 = zoomed out (rare, depends on viewport settings)
   *
   * @example
   * ```tsx
   * const { viewport } = useVisualViewport();
   * if (viewport && viewport.scale > 1.3) {
   *   // Hide floating UI when user zooms in
   *   setShowFloatingButton(false);
   * }
   * ```
   */
  scale: number;
};

/**
 * @description
 * `useVisualViewport` is a React hook that tracks Visual Viewport changes.
 * It returns the actual visible area in mobile WebView, which changes when
 * the keyboard appears or the user zooms/scrolls.
 *
 * @returns {{ viewport: VisualViewportState | null }} An object containing the Visual Viewport state.
 * - viewport `VisualViewportState | null` - Visual Viewport state object, or `null` on the server, on the first client render, and in browsers without the Visual Viewport API;
 * - viewport.width `number` - Viewport width in pixels;
 * - viewport.height `number` - Viewport height in pixels;
 * - viewport.offsetLeft `number` - Viewport left offset in pixels from the layout viewport. Typically 0 unless horizontal scrolling or panning occurs;
 * - viewport.offsetTop `number` - Viewport top offset in pixels from the layout viewport. It is 0 or positive, and grows when the visual viewport scrolls down inside the layout viewport, as iOS does to keep a focused input above the keyboard. Typically remains 0 on Android. It is not the keyboard height, so use `useKeyboardHeight` for that;
 * - viewport.scale `number` - Pinch-zoom scaling factor. 1.0 means no zoom, greater than 1.0 means zoomed in, and less than 1.0 means zoomed out (rare, depends on viewport settings);
 *
 * @see {@link useKeyboardHeight} - Simpler hook for keyboard height only
 *
 * @example
 * function CustomLayout() {
 *   const { viewport } = useVisualViewport();
 *
 *   // Always check for null first
 *   if (!viewport) {
 *     return <div>Visual Viewport not supported</div>;
 *   }
 *
 *   const { width, height, offsetTop, scale } = viewport;
 *
 *   // Hide floating UI when user zooms in
 *   const showFloatingUI = scale <= 1.3;
 *
 *   return (
 *     <div style={{ height }}>
 *       {showFloatingUI && <FloatingButton />}
 *       Viewport-aware content
 *     </div>
 *   );
 * }
 *
 * @example
 * <caption>Detecting zoom</caption>
 * const { viewport } = useVisualViewport();
 * if (viewport && viewport.scale > 1.3) {
 *   // Hide floating UI when user zooms in
 *   setShowFloatingButton(false);
 * }
 *
 * @remarks
 * - **SSR safety**: `viewport` is `null` on the server, on the first client render, and in browsers without the Visual Viewport API. It syncs after mount. Always check for `null` before reading its properties.
 * - **Browser support**: The Visual Viewport API is supported in modern mobile browsers. Where it is missing the hook returns `null`.
 * - **Performance**: Updates are wrapped in React's `startTransition` so viewport changes do not block urgent rendering.
 * - **Simpler alternative**: If you only need the keyboard height, use `useKeyboardHeight()` for a simpler API.
 * - **Platform differences**: On iOS `offsetTop` turns positive when the page scrolls to keep a focused input above the keyboard; on Android it typically stays at 0.
 * - **Use cases**: Detecting the keyboard, reacting to pinch-zoom gestures, building viewport-aware layouts, and showing or hiding UI by zoom level.
 */
export function useVisualViewport(): { viewport: VisualViewportState | null } {
  const [viewport, setViewport] = useState<VisualViewportState | null>(null);

  const updateViewportState = useCallback(() => {
    startTransition(() => {
      setViewport(window.visualViewport != null ? getVisualViewportState(window.visualViewport) : null);
    });
  }, []);

  useEffect(
    function handleVisualViewportChange() {
      updateViewportState();

      window.visualViewport?.addEventListener('resize', updateViewportState);
      window.visualViewport?.addEventListener('scroll', updateViewportState);

      return function cleanup() {
        window.visualViewport?.removeEventListener('resize', updateViewportState);
        window.visualViewport?.removeEventListener('scroll', updateViewportState);
      };
    },
    [updateViewportState]
  );

  return { viewport };
}

function getVisualViewportState(visualViewport: VisualViewport): VisualViewportState {
  return {
    width: visualViewport.width,
    height: visualViewport.height,
    offsetLeft: visualViewport.offsetLeft,
    offsetTop: visualViewport.offsetTop,
    scale: visualViewport.scale,
  };
}
