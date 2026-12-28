import { useCallback, useEffect, useRef, useState } from 'react';

export type UseCopyToClipboardOptions = {
  resetDelayMs?: number;
};

/**
 * @description
 * `useCopyToClipboard` is a React hook that copies text to the clipboard and tells whether the copy succeeded.
 * It uses the Clipboard API, so a copy fails where that API is missing or refuses the write,
 * such as a page served over HTTP or an in-app browser without clipboard permission.
 *
 * @param {UseCopyToClipboardOptions} [options] - Options for the hook.
 * @param {number} [options.resetDelayMs=2000] - The time in milliseconds `isCopied` stays `true` after a successful copy.
 *
 * @returns {[isCopied: boolean, copy: (text: string) => Promise<boolean>]} A tuple:
 * - isCopied `boolean` - `true` for `resetDelayMs` after a successful copy, otherwise `false`;
 * - copy `(text: string) => Promise<boolean>` - A function that copies the text and resolves to `true` if it succeeded, otherwise `false`. It never rejects;
 *
 * @example
 * <caption>Change the button label after a copy</caption>
 * import { useCopyToClipboard } from 'react-simplikit';
 *
 * function AccountNumber({ accountNumber }: { accountNumber: string }) {
 *   const [isCopied, copy] = useCopyToClipboard();
 *
 *   return <button onClick={() => copy(accountNumber)}>{isCopied ? 'Copied' : 'Copy'}</button>;
 * }
 *
 * @example
 * <caption>Show a toast only when the copy fails</caption>
 * import { useCopyToClipboard } from 'react-simplikit';
 *
 * function InviteLink({ url }: { url: string }) {
 *   const [isCopied, copy] = useCopyToClipboard();
 *
 *   const handleClick = async () => {
 *     const succeeded = await copy(url);
 *
 *     if (!succeeded) {
 *       toast('Could not copy the link');
 *     }
 *   };
 *
 *   return <button onClick={handleClick}>{isCopied ? 'Link copied' : 'Copy invite link'}</button>;
 * }
 *
 * @remarks
 * - **User gesture**: Browsers allow a copy only while handling a user action such as a click. Call `copy` directly in the event handler. A copy that runs after an `await`, for example after a request finishes, can be refused, most often in Safari.
 * - **Overlapping copies**: Only the latest copy updates `isCopied`. A copy that settles after a newer one started, or after the component unmounts, still resolves to its own result but leaves the state alone.
 */
export function useCopyToClipboard({ resetDelayMs = 2000 }: UseCopyToClipboardOptions = {}): [
  isCopied: boolean,
  copy: (text: string) => Promise<boolean>,
] {
  const [isCopied, setIsCopied] = useState(false);
  const resetTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latestCopyIdRef = useRef(0);

  useEffect(function ignorePendingCopiesOnUnmount() {
    return () => {
      latestCopyIdRef.current += 1;
      clearTimeout(resetTimeoutRef.current);
      // Activity keeps the state while it hides the component.
      setIsCopied(false);
    };
  }, []);

  const copy = useCallback(
    async (text: string) => {
      latestCopyIdRef.current += 1;
      const copyId = latestCopyIdRef.current;
      const succeeded = await writeToClipboard(text);

      if (copyId !== latestCopyIdRef.current) {
        return succeeded;
      }

      clearTimeout(resetTimeoutRef.current);
      setIsCopied(succeeded);

      if (succeeded) {
        resetTimeoutRef.current = setTimeout(() => setIsCopied(false), resetDelayMs);
      }

      return succeeded;
    },
    [resetDelayMs]
  );

  return [isCopied, copy];
}

async function writeToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);

    return true;
  } catch {
    return false;
  }
}
