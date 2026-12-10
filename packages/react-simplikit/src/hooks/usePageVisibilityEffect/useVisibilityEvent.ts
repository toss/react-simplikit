import { usePageVisibilityEffect } from './usePageVisibilityEffect.ts';

/**
 * @description
 * `useVisibilityEvent` is the name `usePageVisibilityEffect` had in v0.
 *
 * @no-docs
 * @deprecated Use `usePageVisibilityEffect({ onChange })` instead.
 */
export function useVisibilityEvent(
  callback: (visibilityState: 'visible' | 'hidden') => void,
  options: { immediate?: boolean } = {}
) {
  usePageVisibilityEffect({ onChange: callback, ...options });
}
