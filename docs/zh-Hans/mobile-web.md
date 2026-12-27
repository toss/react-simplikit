# 移动端 Web

一组用于解决移动端 Web 环境中常见 UI 难题的 React Hook 和工具函数。

## 为什么是这些 Hook？

移动端 Web 开发有一些桌面端不存在的挑战。每一个都能在 `react-simplikit` 中找到对应的 API：

| 问题                                     | 使用                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 固定在底部的元素被屏幕键盘遮住           | [useAvoidKeyboard](/zh-Hans/hooks/useAvoidKeyboard)                                                          |
| 读取键盘高度或键盘是否可见               | [useKeyboardHeight](/zh-Hans/hooks/useKeyboardHeight)、[isKeyboardVisible](/zh-Hans/utils/isKeyboardVisible) |
| 在底部面板或模态框打开期间锁定 body 滚动 | [useBodyScrollLock](/zh-Hans/hooks/useBodyScrollLock)                                                        |
| 避开刘海和主屏幕指示条                   | [useSafeAreaInset](/zh-Hans/hooks/useSafeAreaInset)、[getSafeAreaInset](/zh-Hans/utils/getSafeAreaInset)     |
| 跟踪用户实际能看到的区域                 | [useVisualViewport](/zh-Hans/hooks/useVisualViewport)                                                        |
| 根据滚动方向显示或隐藏页头               | [useScrollDirection](/zh-Hans/hooks/useScrollDirection)                                                      |
| 根据网络连接调整内容                     | [useNetworkStatus](/zh-Hans/hooks/useNetworkStatus)                                                          |
| 页面切到后台时暂停工作                   | [usePageVisibility](/zh-Hans/hooks/usePageVisibility)                                                        |
| 按平台分支处理                           | [isIOS](/zh-Hans/utils/isIOS)、[isAndroid](/zh-Hans/utils/isAndroid)                                         |

每一项都是从 `react-simplikit` 具名导入的，[参考](/zh-Hans/reference)页面把它们和其余所有 API 列在一起。

## 快速开始

```bash
npm install react-simplikit
```

### CTA 按钮示例

这个示例让底部固定按钮保持在键盘上方。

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

### 聊天输入框示例

这个示例让聊天输入框保持在键盘上方。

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

### 在键盘上方增加间距

键盘打开时，`safeAreaBottom` 会让元素再向上移动指定的距离。键盘隐藏时它不起作用，因此如果要让元素避开主屏幕指示条，请使用 [useSafeAreaInset](/zh-Hans/hooks/useSafeAreaInset)。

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
