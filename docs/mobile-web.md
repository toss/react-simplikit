# Mobile Web

A collection of React hooks and utilities that solve common UI challenges in mobile web environments.

## Why these hooks?

Mobile web development comes with challenges that don't exist on desktop. Each of them has an API in `react-simplikit`:

| Problem                                                    | Use                                                                                          |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| A fixed-bottom element hides behind the on-screen keyboard | [useAvoidKeyboard](/hooks/useAvoidKeyboard)                                                  |
| Read the keyboard height or whether it is visible          | [useKeyboardHeight](/hooks/useKeyboardHeight), [isKeyboardVisible](/utils/isKeyboardVisible) |
| Lock body scroll while a sheet or modal is open            | [useBodyScrollLock](/hooks/useBodyScrollLock)                                                |
| Respect the notch and the home indicator                   | [useSafeAreaInset](/hooks/useSafeAreaInset), [getSafeAreaInset](/utils/getSafeAreaInset)     |
| Track the area the user can actually see                   | [useVisualViewport](/hooks/useVisualViewport)                                                |
| Show or hide a header based on scroll direction            | [useScrollDirection](/hooks/useScrollDirection)                                              |
| Adapt content to the network connection                    | [useNetworkStatus](/hooks/useNetworkStatus)                                                  |
| Pause work when the page goes to the background            | [usePageVisibility](/hooks/usePageVisibility)                                                |
| Branch on the platform                                     | [isIOS](/utils/isIOS), [isAndroid](/utils/isAndroid)                                         |

Every entry is a named import from `react-simplikit`, and the [reference](/reference) lists them alongside everything else.

## Quick Start

```bash
npm install react-simplikit
```

### Button CTA Example

This example keeps a fixed bottom button above the keyboard.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```

### Chat Input Example

This example keeps a chat input field above the keyboard.

```tsx
import { useState } from 'react';
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();
  const [message, setMessage] = useState('');

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        display: 'flex',
        gap: '8px',
        padding: '12px',
        ...style,
      }}
    >
      <input
        type="text"
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder="Type a message..."
        style={{ flex: 1 }}
      />
      <button>Send</button>
    </div>
  );
}
```

### Extra Space Above the Keyboard

`safeAreaBottom` moves the element further up while the keyboard is open. It has no effect while the keyboard is hidden, so use [useSafeAreaInset](/hooks/useSafeAreaInset) to keep the element clear of the home indicator.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard({ safeAreaBottom: 34 });

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```
