# useCopyToClipboard

`useCopyToClipboard` 是一个将文本复制到剪贴板并告知复制是否成功的 React Hook。它使用 Clipboard API，因此在该 API 不存在或拒绝写入的环境中复制会失败，例如通过 HTTP 提供的页面，或没有剪贴板权限的应用内浏览器。

## 接口

```ts
function useCopyToClipboard(
  options?: UseCopyToClipboardOptions
): [isCopied: boolean, copy: (text: string) => Promise<boolean>];
```

### 参数

<Interface
  name="options"
  type="UseCopyToClipboardOptions"
  description="该 Hook 的选项。"
  :nested="[
    {
      name: 'options.resetDelayMs',
      type: 'number',
      required: false,
      defaultValue: '2000',
      description:
        '复制成功后 <code>isCopied</code> 保持为 <code>true</code> 的时间（毫秒）。',
    },
  ]"
/>

### 返回值

<Interface
  name=""
  type="[isCopied: boolean, copy: (text: string) => Promise<boolean>]"
  description="包含以下元素的元组："
  :nested="[
    {
      name: 'isCopied',
      type: 'boolean',
      required: false,
      description:
        '复制成功后的 <code>resetDelayMs</code> 时间内为 <code>true</code>，否则为 <code>false</code>。',
    },
    {
      name: 'copy',
      type: '(text: string) => Promise<boolean>',
      required: false,
      description:
        '复制文本的函数。成功时解析为 <code>true</code>，否则解析为 <code>false</code>，不会被拒绝。',
    },
  ]"
/>

## 示例

### 复制后更改按钮文案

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

### 仅在复制失败时显示 Toast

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

## 备注

- **用户操作**：浏览器只在处理点击等用户操作期间允许复制。请在事件处理函数中直接调用 `copy`。在 `await` 之后执行的复制（例如在请求完成后）可能会被拒绝，这种情况在 Safari 中最常见。
- **重叠的复制**：只有最近一次开始的复制会更新 `isCopied`。如果一次复制在更晚发起的复制开始后，或在组件卸载后才完成，它仍会解析为自身的结果，但不会改变状态。
