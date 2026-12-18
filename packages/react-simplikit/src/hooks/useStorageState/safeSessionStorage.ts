import { generateSessionStorage } from './storage.ts';

/**
 * @description
 * `safeSessionStorage` is a `storage` for `useStorageState` that keeps values in `sessionStorage` and falls back to memory when `sessionStorage` is unavailable.
 *
 * @no-docs
 */
export const safeSessionStorage = generateSessionStorage();
