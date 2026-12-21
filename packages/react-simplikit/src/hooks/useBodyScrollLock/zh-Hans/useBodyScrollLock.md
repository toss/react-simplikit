# useBodyScrollLock

`useBodyScrollLock` 是一个在组件挂载期间锁定 body 滚动的 React Hook。它会在挂载时自动锁定，并在卸载时自动解锁。它适用于模态框和抽屉等覆盖层组件，这些组件必须防止其后的页面滚动。

## 接口

```ts
function useBodyScrollLock(): void;
```

### 参数

此函数不接受任何参数。

### 返回值

此函数不返回任何值。

## 示例

### 基本用法

```tsx
function Modal() {
  useBodyScrollLock();
  return <div className="modal">Modal content</div>;
}
```

### 嵌套模态框

```tsx
// 每个覆盖层各自锁定；关闭对话框后，只要模态框仍然打开，body 就保持锁定
function Modal() {
  useBodyScrollLock();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="modal">
      <button onClick={() => setConfirming(true)}>Delete</button>
      {confirming && <ConfirmDialog onClose={() => setConfirming(false)} />}
    </div>
  );
}

function ConfirmDialog({ onClose }: { onClose: () => void }) {
  useBodyScrollLock();
  return <button onClick={onClose}>Cancel</button>;
}
```

## 备注

- **SSR 安全性**：锁定是在 `useEffect` 内应用的，该 effect 只在客户端运行，因此此 Hook 在服务端渲染期间是安全的。
- **自动清理**：当组件卸载时，锁会被释放。
- **多个模态框**：当多个使用此 Hook 的组件同时挂载时，`body` 会一直保持锁定，直到最后一个组件卸载。只有此 Hook 会统计锁定次数；直接调用 `enableBodyScrollLock` 或 `disableBodyScrollLock` 不计入，因此直接调用 `disableBodyScrollLock` 仍会解除 `body` 的锁定。
- **锁定方式**：`enableBodyScrollLock` 将 `body` 固定在原位（`position: fixed` 配合 `overflow: hidden`），并将滚动位置保存在 data 属性中；`disableBodyScrollLock` 会还原锁定前 `body` 上的内联样式（锁定期间被其他代码修改的样式保持不变），并立即回到保存的位置，即使根元素（`html`）设置了 `scroll-behavior: smooth`。
