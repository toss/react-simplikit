import { generateStorage } from './storage.ts';

/**
 * @description
 * `safeLocalStorage` is the default `storage` of `useStorageState`. It keeps values in `localStorage` and falls back to memory when `localStorage` is unavailable.
 *
 * @no-docs
 */
export const safeLocalStorage = generateStorage();
