import { createElement, type ExoticComponent, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useCopyToClipboard } from './useCopyToClipboard.ts';

type ActivityProps = { mode: 'visible' | 'hidden'; children?: ReactNode };

// react-dom 19.1 already renders Activity, but `react` exports the component only from 19.2.
const Activity = Symbol.for('react.activity') as unknown as ExoticComponent<ActivityProps>;

function mockClipboard(writeText: (text: string) => Promise<void>) {
  const spy = vi.fn(writeText);

  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: spy } });

  return spy;
}

function removeClipboard() {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
}

function createDeferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

async function copy(result: { current: ReturnType<typeof useCopyToClipboard> }, text: string) {
  let succeeded: boolean | undefined;

  await act(async () => {
    succeeded = await result.current[1](text);
  });

  return succeeded;
}

describe('useCopyToClipboard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    removeClipboard();
    vi.restoreAllMocks();
  });

  it('is safe on server side rendering', () => {
    const result = renderHookSSR.serverOnly(() => useCopyToClipboard());

    expect(result.current?.[0]).toBe(false);
  });

  describe('with the Clipboard API', () => {
    it('copies the text and sets isCopied', async () => {
      const writeText = mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard());

      expect(result.current[0]).toBe(false);

      await expect(copy(result, '110-123-456789')).resolves.toBe(true);

      expect(writeText).toHaveBeenCalledWith('110-123-456789');
      expect(result.current[0]).toBe(true);
    });

    it('resets isCopied after 2000ms by default', async () => {
      mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard());

      await copy(result, 'text');

      act(() => vi.advanceTimersByTime(1999));
      expect(result.current[0]).toBe(true);

      act(() => vi.advanceTimersByTime(1));
      expect(result.current[0]).toBe(false);
    });

    it('resets isCopied after the given resetDelayMs', async () => {
      mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard({ resetDelayMs: 500 }));

      await copy(result, 'text');

      act(() => vi.advanceTimersByTime(499));
      expect(result.current[0]).toBe(true);

      act(() => vi.advanceTimersByTime(1));
      expect(result.current[0]).toBe(false);
    });

    it('restarts the reset delay when copying again', async () => {
      mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard());

      await copy(result, 'first');
      act(() => vi.advanceTimersByTime(1500));
      await copy(result, 'second');

      act(() => vi.advanceTimersByTime(1500));
      expect(result.current[0]).toBe(true);

      act(() => vi.advanceTimersByTime(500));
      expect(result.current[0]).toBe(false);
    });

    it('clears the reset timeout on unmount', async () => {
      mockClipboard(() => Promise.resolve());
      const { result, unmount } = renderHook(() => useCopyToClipboard());

      await copy(result, 'text');
      expect(vi.getTimerCount()).toBe(1);

      unmount();

      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('resets isCopied when Activity hides the component before the delay ends', async () => {
    mockClipboard(() => Promise.resolve());
    let mode: ActivityProps['mode'] = 'visible';
    const { result, rerender } = renderHook(() => useCopyToClipboard(), {
      wrapper: ({ children }) => createElement(Activity, { mode }, children),
    });

    await copy(result, 'text');
    expect(result.current[0]).toBe(true);

    mode = 'hidden';
    rerender();
    mode = 'visible';
    rerender();

    expect(result.current[0]).toBe(false);
  });

  describe('failure', () => {
    it('resolves to false when the Clipboard API rejects', async () => {
      mockClipboard(() => Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')));
      const { result } = renderHook(() => useCopyToClipboard());

      await expect(copy(result, 'text')).resolves.toBe(false);

      expect(result.current[0]).toBe(false);
    });

    it('resolves to false when the Clipboard API does not exist', async () => {
      removeClipboard();
      const { result } = renderHook(() => useCopyToClipboard());

      await expect(copy(result, 'text')).resolves.toBe(false);

      expect(result.current[0]).toBe(false);
    });

    it('resolves to false when navigator does not exist', async () => {
      const { result } = renderHook(() => useCopyToClipboard());
      vi.stubGlobal('navigator', undefined);

      await expect(copy(result, 'text')).resolves.toBe(false);
    });

    it('clears isCopied when a later copy fails', async () => {
      const writeText = mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard());

      await copy(result, 'first');
      expect(result.current[0]).toBe(true);

      writeText.mockRejectedValueOnce(new Error('denied'));
      await copy(result, 'second');

      expect(result.current[0]).toBe(false);
    });
  });

  describe('overlapping copies', () => {
    it('keeps isCopied when an older copy fails after a newer one succeeds', async () => {
      const older = createDeferred();
      const writeText = mockClipboard(() => older.promise);
      const { result } = renderHook(() => useCopyToClipboard());

      let olderResult: Promise<boolean> | undefined;
      act(() => {
        olderResult = result.current[1]('older');
      });

      writeText.mockImplementationOnce(() => Promise.resolve());
      await copy(result, 'newer');
      expect(result.current[0]).toBe(true);

      await act(async () => {
        older.reject(new Error('denied'));
        await olderResult;
      });

      await expect(olderResult).resolves.toBe(false);
      expect(result.current[0]).toBe(true);
    });

    it('ignores a copy that settles after unmount', async () => {
      const pending = createDeferred();
      mockClipboard(() => pending.promise);
      const { result, unmount } = renderHook(() => useCopyToClipboard());

      let pendingResult: Promise<boolean> | undefined;
      act(() => {
        pendingResult = result.current[1]('text');
      });

      unmount();

      await act(async () => {
        pending.resolve();
        await pendingResult;
      });

      await expect(pendingResult).resolves.toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
