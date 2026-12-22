# useMediaQuery

`useMediaQuery` 是一个判断文档是否匹配 CSS 媒体查询的 React Hook。它只在结果变化时重新渲染，因此比在每次 `resize` 事件中比较窗口尺寸的开销更小。当结果决定要渲染或执行的内容时使用它，例如按屏幕尺寸渲染不同的组件、启用仅限触摸设备的交互，或播放遵循 `prefers-reduced-motion` 的动画。如果只是改变样式，请优先使用 CSS。

## 接口

```ts
function useMediaQuery(query: string, options?: UseMediaQueryOptions): boolean;
```

### 参数

<Interface
  required
  name="query"
  type="string"
  description="要匹配的媒体查询，例如 <code>'(max-width: 768px)'</code>。"
/>

<Interface
  name="options"
  type="UseMediaQueryOptions"
  description="该 Hook 的选项。"
  :nested="[
    {
      name: 'options.defaultValue',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        '无法计算查询结果时返回的值：服务端渲染期间、hydration 期间，以及没有 <code>window.matchMedia</code> 的环境。',
    },
  ]"
/>

### 返回值

<Interface
  name=""
  type="boolean"
  description="文档当前匹配该媒体查询时为 <code>true</code>，否则为 <code>false</code>。"
/>

## 示例

### 按屏幕尺寸渲染不同的组件

```tsx
import { useMediaQuery } from 'react-simplikit';

function Menu() {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return isMobile ? <BottomSheetMenu /> : <DropdownMenu />;
}
```

### 遵循减弱动态效果的偏好设置

```tsx
import { useMediaQuery } from 'react-simplikit';

function Confetti() {
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
    { defaultValue: true }
  );

  if (prefersReducedMotion) {
    return null;
  }

  return <ConfettiAnimation />;
}
```

## 备注

- **SSR 安全性**：服务端渲染和 hydration 渲染都返回 `defaultValue`，因此标记始终一致。hydration 完成后，该 Hook 会立即切换为真实值。
- **后续挂载无闪烁**：在 hydration 之后挂载的组件，或纯客户端应用中的组件，从首次渲染起就返回真实值。
