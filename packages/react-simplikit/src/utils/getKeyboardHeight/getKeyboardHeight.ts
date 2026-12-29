import { isServer } from '../isServer/index.ts';

/**
 * @description
 * `getKeyboardHeight` is a utility function that returns the current on-screen keyboard height in pixels.
 *
 * This function uses the Visual Viewport API to calculate the keyboard height.
 * It assumes a modern environment where Visual Viewport is supported
 * (Safari / WKWebView 14+, Chrome / Android WebView 80+).
 *
 * The keyboard height is computed as:
 *   `window.innerHeight - visualViewport.height - visualViewport.offsetTop`
 *
 * While the page is pinch-zoomed, the height is 0 if `visualViewport.height * visualViewport.scale`
 * still covers the layout viewport (`document.documentElement.clientHeight`), because nothing is hiding it.
 *
 * The subtraction of `offsetTop` is required to correctly handle iOS behavior
 * where the visual viewport may shift vertically when the keyboard appears.
 *
 * @returns {number} The keyboard height in pixels. Returns 0 if the keyboard is not visible.
 *
 * @example
 * const height = getKeyboardHeight();
 *
 * if (height > 0) {
 *   footer.style.paddingBottom = `${height}px`;
 * }
 */
export function getKeyboardHeight(): number {
  if (isServer()) {
    return 0;
  }

  const visualViewport = window.visualViewport;
  if (visualViewport == null) {
    // Defensive guard; not expected to run in supported environments
    return 0;
  }
  if (isOnlyPinchZoomed(visualViewport)) {
    return 0;
  }
  const height = window.innerHeight - visualViewport.height - visualViewport.offsetTop;
  return Math.max(0, height);
}

// Pinch zoom shrinks the visual viewport too. `window.innerHeight` shrinks with it in iOS Safari but not in
// Chrome, so compare against the layout viewport. Rounding drops the float error of `height * scale`.
function isOnlyPinchZoomed({ height, scale }: VisualViewport): boolean {
  return scale > 1 && Math.round(height * scale) >= document.documentElement.clientHeight;
}
