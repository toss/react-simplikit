# useBodyScrollLock

`useBodyScrollLock` 是一个在组件挂载期间锁定 body 滚动的 React Hook。它会在挂载时自动锁定，并在卸载时自动解锁。它适用于模态框和抽屉等覆盖层组件，这些组件必须防止其后的页面滚动。

## 接口

```ts
function useBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
```

### 参数

<Interface
  name="options"
  type="EnableBodyScrollLockOptions"
  description="锁定选项。"
  :nested="[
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

### 滚动条消失时避免页面移位

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
  return <div className="modal">Modal content</div>;
}
```

### 多个模态框 - 单一锁定模式

```tsx
// Lock once at the parent level instead of in every overlapping modal
function BodyScrollLock() {
  useBodyScrollLock();
  return null;
}

function App() {
  const hasModal = showModal1 || showModal2;

  return (
    <>
      {hasModal && <BodyScrollLock />}
      {showModal1 && <Modal1 />}
      {showModal2 && <Modal2 />}
    </>
  );
}
```

## 备注

- **SSR 安全性**：锁定是在 `useEffect` 内应用的，该 effect 只在客户端运行，因此此 Hook 在服务端渲染期间是安全的。
- **自动清理**：当组件卸载时，锁会被释放。
- **多个模态框**：当多个模态框重叠时，应在父级锁定一次，而不是在每个模态框中分别锁定，以避免冲突并保持行为一致。
- **滚动条间隙**：启用 `reserveScrollbarGap` 后，锁定期间 `body` 的 `padding-right` 会增加滚动条的宽度，解锁后恢复为之前的内联值。如果页面已经为滚动条自行给 `body` 添加了 padding，请保持关闭，以免重复预留间隙。它不会移动 `position: fixed` 的元素。
- **锁定方式**：`enableBodyScrollLock` 将 `body` 固定在原位（`position: fixed` 配合 `overflow: hidden`），并将滚动位置保存在 data 属性中；`disableBodyScrollLock` 会还原锁定前 `body` 上的内联样式（锁定期间被其他代码修改的样式保持不变），并立即回到保存的位置，即使根元素（`html`）设置了 `scroll-behavior: smooth`。
