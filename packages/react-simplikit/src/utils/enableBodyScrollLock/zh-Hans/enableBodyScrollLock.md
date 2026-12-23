# enableBodyScrollLock

`enableBodyScrollLock` 是一个锁定 body 滚动的工具函数。它通过应用固定定位来阻止 body 滚动，在打开模态框、抽屉或其他覆盖层组件时很有用。

在 SSR 环境中调用是安全的（在服务端为空操作）。
在解除锁定之前，重复调用不会产生额外效果。

## 接口

```ts
function enableBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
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

```tsx
// When modal opens
enableBodyScrollLock();

// When modal closes
disableBodyScrollLock();
```

### 滚动条消失时避免页面移位

```tsx
enableBodyScrollLock({ reserveScrollbarGap: true });
```

## 备注

- **滚动条间隙**：启用 `reserveScrollbarGap` 后，锁定期间 `body` 的 `padding-right` 会增加滚动条的宽度，解锁后恢复为之前的内联值。如果锁定期间滚动条的空间仍然保留（例如 `scrollbar-gutter: stable`），则不会添加任何内容。如果页面已经为滚动条自行给 `body` 添加了 padding，请保持关闭，以免重复预留间隙。它不会移动 `position: fixed` 的元素。
