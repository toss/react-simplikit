import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useCopyToClipboard } from './useCopyToClipboard.ts';

function mockClipboard(writeText: (text: string) => Promise<void>) {
  const spy = vi.fn(writeText);

  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: spy } });

  return spy;
}

function removeClipboard() {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
}

function mockExecCommand(implementation: () => boolean) {
  const spy = vi.fn(implementation);

  document.execCommand = spy;

  return spy;
}

async function copy(result: { current: ReturnType<typeof useCopyToClipboard> }, text: string) {
  let succeeded: boolean | undefined;

  await act(async () => {
    succeeded = await result.current.copy(text);
  });

  return succeeded;
}

describe('useCopyToClipboard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    removeClipboard();
    Reflect.deleteProperty(document, 'execCommand');
    vi.restoreAllMocks();
  });

  it('is safe on server side rendering', () => {
    const result = renderHookSSR.serverOnly(() => useCopyToClipboard());

    expect(result.current?.isCopied).toBe(false);
  });

  describe('with the Clipboard API', () => {
    it('copies the text and sets isCopied', async () => {
      const writeText = mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard());

      expect(result.current.isCopied).toBe(false);

      await expect(copy(result, '110-123-456789')).resolves.toBe(true);

      expect(writeText).toHaveBeenCalledWith('110-123-456789');
      expect(result.current.isCopied).toBe(true);
    });

    it('resets isCopied after 2000ms by default', async () => {
      mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard());

      await copy(result, 'text');

      act(() => vi.advanceTimersByTime(1999));
      expect(result.current.isCopied).toBe(true);

      act(() => vi.advanceTimersByTime(1));
      expect(result.current.isCopied).toBe(false);
    });

    it('resets isCopied after the given resetDelayMs', async () => {
      mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard({ resetDelayMs: 500 }));

      await copy(result, 'text');

      act(() => vi.advanceTimersByTime(499));
      expect(result.current.isCopied).toBe(true);

      act(() => vi.advanceTimersByTime(1));
      expect(result.current.isCopied).toBe(false);
    });

    it('restarts the reset delay when copying again', async () => {
      mockClipboard(() => Promise.resolve());
      const { result } = renderHook(() => useCopyToClipboard());

      await copy(result, 'first');
      act(() => vi.advanceTimersByTime(1500));
      await copy(result, 'second');

      act(() => vi.advanceTimersByTime(1500));
      expect(result.current.isCopied).toBe(true);

      act(() => vi.advanceTimersByTime(500));
      expect(result.current.isCopied).toBe(false);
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

  describe('fallback', () => {
    it('uses execCommand when the Clipboard API rejects', async () => {
      mockClipboard(() => Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')));
      let copiedValue: string | undefined;
      const execCommand = mockExecCommand(() => {
        copiedValue = document.querySelector('textarea')?.value;
        return true;
      });
      const { result } = renderHook(() => useCopyToClipboard());

      await expect(copy(result, 'text')).resolves.toBe(true);

      expect(execCommand).toHaveBeenCalledWith('copy');
      expect(copiedValue).toBe('text');
      expect(result.current.isCopied).toBe(true);
    });

    it('uses execCommand when the Clipboard API does not exist', async () => {
      removeClipboard();
      const execCommand = mockExecCommand(() => true);
      const { result } = renderHook(() => useCopyToClipboard());

      await expect(copy(result, 'text')).resolves.toBe(true);

      expect(execCommand).toHaveBeenCalledWith('copy');
    });

    it('removes the textarea and returns focus to the focused element', async () => {
      removeClipboard();
      mockExecCommand(() => true);
      const button = document.createElement('button');
      document.body.appendChild(button);
      button.focus();
      const { result } = renderHook(() => useCopyToClipboard());

      await copy(result, 'text');

      expect(document.querySelector('textarea')).toBeNull();
      expect(document.activeElement).toBe(button);

      document.body.removeChild(button);
    });

    it('does not throw when no element had focus', async () => {
      removeClipboard();
      mockExecCommand(() => true);
      vi.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
      const { result } = renderHook(() => useCopyToClipboard());

      await expect(copy(result, 'text')).resolves.toBe(true);
    });
  });

  describe('failure', () => {
    it('resolves to false when execCommand reports a failure', async () => {
      removeClipboard();
      mockExecCommand(() => false);
      const { result } = renderHook(() => useCopyToClipboard());

      await expect(copy(result, 'text')).resolves.toBe(false);

      expect(result.current.isCopied).toBe(false);
    });

    it('resolves to false and removes the textarea when execCommand throws', async () => {
      removeClipboard();
      mockExecCommand(() => {
        throw new Error('execCommand is not supported');
      });
      const { result } = renderHook(() => useCopyToClipboard());

      await expect(copy(result, 'text')).resolves.toBe(false);

      expect(document.querySelector('textarea')).toBeNull();
    });

    it('clears isCopied when a later copy fails', async () => {
      const writeText = mockClipboard(() => Promise.resolve());
      mockExecCommand(() => false);
      const { result } = renderHook(() => useCopyToClipboard());

      await copy(result, 'first');
      expect(result.current.isCopied).toBe(true);

      writeText.mockRejectedValueOnce(new Error('denied'));
      await copy(result, 'second');

      expect(result.current.isCopied).toBe(false);
    });
  });
});
