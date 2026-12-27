import { createElement, type ExoticComponent, type ReactNode } from 'react';
import { act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useLoading } from './useLoading.ts';

type ActivityProps = { mode: 'visible' | 'hidden'; children?: ReactNode };

// react-dom 19.1 already renders Activity, but `react` exports the component only from 19.2.
const Activity = Symbol.for('react.activity') as unknown as ExoticComponent<ActivityProps>;

describe('useLoading', () => {
  it('is safe on server side rendering', () => {
    const result = renderHookSSR.serverOnly(() => useLoading());

    const [bool] = result.current;

    expect(bool).toBe(false);
  });

  it('should start with loading as false', async () => {
    const { result } = await renderHookSSR(() => useLoading());
    const [isLoading] = result.current;

    expect(isLoading).toBe(false);
  });

  it('should set loading to true when startLoading is called with a pending promise', async () => {
    const { result } = await renderHookSSR(() => useLoading());
    const [, startLoading] = result.current;

    let resolvePromise: () => void;
    const mockPromise = new Promise<void>(resolve => {
      resolvePromise = resolve;
    });

    await act(async () => {
      startLoading(mockPromise);
    });

    const [isLoading] = result.current;
    expect(isLoading).toBe(true);

    await act(async () => {
      resolvePromise?.();
    });

    await act(async () => {
      await mockPromise;
    });

    const [isLoadingAfterResolve] = result.current;
    expect(isLoadingAfterResolve).toBe(false);
  });

  it('should return the resolved value from the promise', async () => {
    const { result } = await renderHookSSR(() => useLoading());
    const [, startLoading] = result.current;

    const mockPromise = Promise.resolve('test-value');

    let resolvedValue;
    await act(async () => {
      resolvedValue = await startLoading(mockPromise);
    });

    expect(resolvedValue).toBe('test-value');
  });

  it('should return the resolved value without an error when the promise settles after unmount', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result, unmount } = await renderHookSSR(() => useLoading());
    const [, startLoading] = result.current;

    let resolvePromise: (value: string) => void = () => {};
    const promise = new Promise<string>(resolve => {
      resolvePromise = resolve;
    });

    let started: Promise<string> = Promise.resolve('');
    await act(async () => {
      started = startLoading(promise);
    });

    unmount();

    await act(async () => {
      resolvePromise('test-value');
      await expect(started).resolves.toBe('test-value');
    });

    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('should stay loading until every overlapping promise has settled', async () => {
    const { result } = await renderHookSSR(() => useLoading());
    const [, startLoading] = result.current;

    let resolveFirst: () => void = () => {};
    let resolveSecond: () => void = () => {};
    const first = new Promise<void>(resolve => {
      resolveFirst = resolve;
    });
    const second = new Promise<void>(resolve => {
      resolveSecond = resolve;
    });

    await act(async () => {
      startLoading(first);
      startLoading(second);
    });

    expect(result.current[0]).toBe(true);

    await act(async () => {
      resolveFirst();
      await first;
    });

    expect(result.current[0]).toBe(true);

    await act(async () => {
      resolveSecond();
      await second;
    });

    expect(result.current[0]).toBe(false);
  });

  it('should stay loading while another promise is pending after one rejects', async () => {
    const { result } = await renderHookSSR(() => useLoading());
    const [, startLoading] = result.current;

    let rejectFirst: (error: Error) => void = () => {};
    let resolveSecond: () => void = () => {};
    const first = new Promise<void>((_, reject) => {
      rejectFirst = reject;
    });
    const second = new Promise<void>(resolve => {
      resolveSecond = resolve;
    });

    let firstResult: Promise<void> = Promise.resolve();
    await act(async () => {
      firstResult = startLoading(first);
      startLoading(second);
    });

    await act(async () => {
      rejectFirst(new Error('failed'));
      await expect(firstResult).rejects.toThrow('failed');
    });

    expect(result.current[0]).toBe(true);

    await act(async () => {
      resolveSecond();
      await second;
    });

    expect(result.current[0]).toBe(false);
  });

  it('should not stay loading when the promise settles while hidden by Activity', async () => {
    let mode: ActivityProps['mode'] = 'visible';
    const { result, rerender } = await renderHookSSR(() => useLoading(), {
      wrapper: ({ children }) => createElement(Activity, { mode }, children),
    });
    const [, startLoading] = result.current;

    let resolvePromise: () => void = () => {};
    const promise = new Promise<void>(resolve => {
      resolvePromise = resolve;
    });

    await act(async () => {
      startLoading(promise);
    });

    expect(result.current[0]).toBe(true);

    mode = 'hidden';
    rerender();

    await act(async () => {
      resolvePromise();
      await promise;
    });

    mode = 'visible';
    rerender();

    expect(result.current[0]).toBe(false);
  });
});
