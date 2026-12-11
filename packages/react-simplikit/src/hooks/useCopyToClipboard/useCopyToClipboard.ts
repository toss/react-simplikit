import { useCallback, useEffect, useRef, useState } from 'react';

export type UseCopyToClipboardOptions = {
  resetDelayMs?: number;
};

export type UseCopyToClipboardReturn = {
  isCopied: boolean;
  copy: (text: string) => Promise<boolean>;
};

/**
 * @description
 * `useCopyToClipboard` is a React hook that copies text to the clipboard and tells whether the copy succeeded.
 * It uses the Clipboard API and falls back to `document.execCommand('copy')` where that API is missing or refuses the write,
 * such as a page served over HTTP or an in-app browser without clipboard permission.
 *
 * @param {UseCopyToClipboardOptions} [options] - Options for the hook.
 * @param {number} [options.resetDelayMs=2000] - The time in milliseconds `isCopied` stays `true` after a successful copy.
 *
 * @returns {UseCopyToClipboardReturn} An object with the copy state and the copy function.
 * - isCopied `boolean` - `true` for `resetDelayMs` after a successful copy, otherwise `false`;
 * - copy `(text: string) => Promise<boolean>` - A function that copies the text and resolves to `true` if it succeeded, otherwise `false`. It never rejects;
 *
 * @example
 * <caption>Change the button label after a copy</caption>
 * import { useCopyToClipboard } from 'react-simplikit';
 *
 * function AccountNumber({ accountNumber }: { accountNumber: string }) {
 *   const { isCopied, copy } = useCopyToClipboard();
 *
 *   return <button onClick={() => copy(accountNumber)}>{isCopied ? 'Copied' : 'Copy'}</button>;
 * }
 *
 * @example
 * <caption>Show a toast with the result</caption>
 * import { useCopyToClipboard } from 'react-simplikit';
 *
 * function InviteLink({ url }: { url: string }) {
 *   const { copy } = useCopyToClipboard();
 *
 *   const handleClick = async () => {
 *     const succeeded = await copy(url);
 *
 *     toast(succeeded ? 'Link copied' : 'Could not copy the link');
 *   };
 *
 *   return <button onClick={handleClick}>Copy invite link</button>;
 * }
 *
 * @remarks
 * - **User gesture**: Browsers allow a copy only while handling a user action such as a click. Call `copy` directly in the event handler. A copy that runs after an `await`, for example after a request finishes, can be refused, most often in Safari.
 * - **Fallback**: The fallback selects a hidden `textarea` to copy from, then removes it and returns focus to the element that had it.
 */
export function useCopyToClipboard({ resetDelayMs = 2000 }: UseCopyToClipboardOptions = {}): UseCopyToClipboardReturn {
  const [isCopied, setIsCopied] = useState(false);
  const resetTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(function clearResetTimeoutOnUnmount() {
    return () => {
      clearTimeout(resetTimeoutRef.current);
    };
  }, []);

  const copy = useCallback(
    async (text: string) => {
      const succeeded = await writeToClipboard(text);

      clearTimeout(resetTimeoutRef.current);
      setIsCopied(succeeded);

      if (succeeded) {
        resetTimeoutRef.current = setTimeout(() => setIsCopied(false), resetDelayMs);
      }

      return succeeded;
    },
    [resetDelayMs]
  );

  return { isCopied, copy };
}

async function writeToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard !== undefined) {
    try {
      await navigator.clipboard.writeText(text);

      return true;
    } catch {
      return copyWithExecCommand(text);
    }
  }

  return copyWithExecCommand(text);
}

function copyWithExecCommand(text: string): boolean {
  const previouslyFocused = document.activeElement;
  const textarea = document.createElement('textarea');

  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';

  document.body.appendChild(textarea);
  textarea.select();

  let succeeded: boolean;

  try {
    succeeded = document.execCommand('copy');
  } catch {
    succeeded = false;
  }

  document.body.removeChild(textarea);

  if (previouslyFocused instanceof HTMLElement) {
    previouslyFocused.focus();
  }

  return succeeded;
}
