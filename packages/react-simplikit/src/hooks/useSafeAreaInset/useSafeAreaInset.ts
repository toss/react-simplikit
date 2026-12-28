import { startTransition, useCallback, useEffect, useState } from 'react';

import { getSafeAreaInset, type SafeAreaInset } from '../../utils/getSafeAreaInset/index.ts';
import { isServer } from '../../utils/isServer/index.ts';

/**
 * @description
 * `useSafeAreaInset` is a React hook that tracks safe area inset changes.
 * It returns the safe area insets that automatically update when the screen
 * orientation changes (e.g., portrait to landscape).
 *
 * Safe area insets account for device-specific UI elements:
 * - **top**: Notch, Dynamic Island, or status bar
 * - **bottom**: Home indicator on Face ID devices
 * - **left/right**: Rounded corners in landscape mode
 *
 * The insets are usually 0 unless the viewport meta tag includes `viewport-fit=cover`.
 *
 * @returns {SafeAreaInset} An object containing safe area insets for all four sides.
 * - top `number` - Top safe area inset in pixels. Accounts for the notch, Dynamic Island, or status bar;
 * - bottom `number` - Bottom safe area inset in pixels. Accounts for the home indicator on Face ID devices;
 * - left `number` - Left safe area inset in pixels. Accounts for rounded corners in landscape mode;
 * - right `number` - Right safe area inset in pixels. Accounts for rounded corners in landscape mode;
 *
 * @example
 * function MyComponent() {
 *   const safeArea = useSafeAreaInset();
 *
 *   return (
 *     <div style={{
 *       paddingTop: safeArea.top,
 *       paddingBottom: safeArea.bottom,
 *       paddingLeft: safeArea.left,
 *       paddingRight: safeArea.right,
 *     }}>
 *       Content that respects safe areas
 *     </div>
 *   );
 * }
 *
 * @example
 * // Automatically updates when screen rotates
 * function RotationAwareHeader() {
 *   const { top, left, right } = useSafeAreaInset();
 *
 *   return (
 *     <header style={{
 *       paddingTop: top,
 *       paddingLeft: left,
 *       paddingRight: right,
 *     }}>
 *       Header content
 *     </header>
 *   );
 * }
 */
export function useSafeAreaInset(): SafeAreaInset {
  const [inset, setInset] = useState<SafeAreaInset>({ top: 0, bottom: 0, left: 0, right: 0 });

  const updateInset = useCallback(() => {
    const next = getSafeAreaInset();

    startTransition(() => {
      setInset(prev =>
        prev.top === next.top && prev.bottom === next.bottom && prev.left === next.left && prev.right === next.right
          ? prev
          : next
      );
    });
  }, []);

  useEffect(
    function handleOrientationChange() {
      if (isServer()) {
        return;
      }

      updateInset();

      // Listen to resize event for orientation changes
      window.addEventListener('resize', updateInset);

      // Also listen to orientationchange for better compatibility on some devices
      window.addEventListener('orientationchange', updateInset);

      return function cleanup() {
        window.removeEventListener('resize', updateInset);
        window.removeEventListener('orientationchange', updateInset);
      };
    },
    [updateInset]
  );

  return inset;
}
