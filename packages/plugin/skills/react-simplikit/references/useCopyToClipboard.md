# useCopyToClipboard

`useCopyToClipboard` is a React hook that copies text to the clipboard and tells whether the copy succeeded.
It uses the Clipboard API, so a copy fails where that API is missing or refuses the write,
such as a page served over HTTP or an in-app browser without clipboard permission.

## Interface

```ts
function useCopyToClipboard(
  options?: UseCopyToClipboardOptions
): [isCopied: boolean, copy: (text: string) => Promise<boolean>];
```

### Parameters

<Interface
  name="options"
  type="UseCopyToClipboardOptions"
  description="Options for the hook."
  :nested="[
    {
      name: 'options.resetDelayMs',
      type: 'number',
      required: false,
      defaultValue: '2000',
      description:
        'The time in milliseconds <code>isCopied</code> stays <code>true</code> after a successful copy.',
    },
  ]"
/>

### Return Value

<Interface
  name=""
  type="[isCopied: boolean, copy: (text: string) => Promise<boolean>]"
  description="A tuple:"
  :nested="[
    {
      name: 'isCopied',
      type: 'boolean',
      required: false,
      description:
        '<code>true</code> for <code>resetDelayMs</code> after a successful copy, otherwise <code>false</code>.',
    },
    {
      name: 'copy',
      type: '(text: string) => Promise<boolean>',
      required: false,
      description:
        'A function that copies the text and resolves to <code>true</code> if it succeeded, otherwise <code>false</code>. It never rejects.',
    },
  ]"
/>

## Example

### Change the button label after a copy

```tsx
import { useCopyToClipboard } from 'react-simplikit';

function AccountNumber({ accountNumber }: { accountNumber: string }) {
  const [isCopied, copy] = useCopyToClipboard();

  return (
    <button onClick={() => copy(accountNumber)}>
      {isCopied ? 'Copied' : 'Copy'}
    </button>
  );
}
```

### Show a toast only when the copy fails

```tsx
import { useCopyToClipboard } from 'react-simplikit';

function InviteLink({ url }: { url: string }) {
  const [isCopied, copy] = useCopyToClipboard();

  const handleClick = async () => {
    const succeeded = await copy(url);

    if (!succeeded) {
      toast('Could not copy the link');
    }
  };

  return (
    <button onClick={handleClick}>
      {isCopied ? 'Link copied' : 'Copy invite link'}
    </button>
  );
}
```

## Notes

- **User gesture**: Browsers allow a copy only while handling a user action such as a click. Call `copy` directly in the event handler. A copy that runs after an `await`, for example after a request finishes, can be refused, most often in Safari.
- **Overlapping copies**: Only the latest copy updates `isCopied`. A copy that settles after a newer one started, or after the component unmounts, still resolves to its own result but leaves the state alone.
