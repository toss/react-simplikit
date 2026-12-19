# useBodyScrollLock

`useBodyScrollLock` 是一个在组件挂载期间锁定 body 滚动的 React Hook。它会在挂载时自动锁定，并在卸载时自动解锁。它适用于模态框和抽屉等覆盖层组件，这些组件必须防止其后的页面滚动。

## 接口

```ts
function useBodyScrollLock(options?: Object): void;
```

### 参数

<Interface
  name="options"
  type="Object"
  description="滚动锁定的选项。"
  :nested="[
    {
      name: 'options.enabled',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        '是否锁定 body 滚动。设为 <code>false</code> 时，无需卸载组件即可解除锁定。',
    },
    {
      name: 'options.reserveScrollbarGap',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        '锁定期间将滚动条的宽度保留为 body 的 <code>padding-right</code>，这样滚动条消失时页面不会向侧面移动。',
    },
  ]"
/>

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

### 保持挂载的覆盖层

```tsx
function Drawer({ isOpen }: { isOpen: boolean }) {
  useBodyScrollLock({ enabled: isOpen });
  return (
    <aside className={isOpen ? 'drawer open' : 'drawer'}>Drawer content</aside>
  );
}
```

### 滚动条消失时避免页面移位

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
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
- **多个模态框**：当多个使用此 Hook 的组件同时持有锁时，`body` 会一直保持锁定，直到最后一个锁被释放。只有此 Hook 会对锁计数，因此直接调用 `disableBodyScrollLock` 无论如何都会解除 `body` 的锁定。
- **滚动条间隙**：启用 `reserveScrollbarGap` 后，锁定期间 `body` 的 `padding-right` 会增加滚动条的宽度，解锁后恢复为之前的内联值。如果锁定期间滚动条的空间仍然保留（例如 `scrollbar-gutter: stable`），则不会添加任何内容。如果页面已经为滚动条自行给 `body` 添加了 padding，请保持关闭，以免重复预留间隙。它不会移动 `position: fixed` 的元素。
- **锁定方式**：`enableBodyScrollLock` 将 `body` 固定在原位（`position: fixed` 配合 `overflow: hidden`），并将滚动位置保存在 data 属性中；`disableBodyScrollLock` 会还原锁定前 `body` 上的内联样式（锁定期间被其他代码修改的样式保持不变），并立即回到保存的位置，即使根元素（`html`）设置了 `scroll-behavior: smooth`。
