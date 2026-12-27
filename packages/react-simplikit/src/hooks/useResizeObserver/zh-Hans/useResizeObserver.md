# useResizeObserver

`useResizeObserver` 是一个检测特定 DOM 元素尺寸变化的 React Hook。它使用 `ResizeObserver` API，每当元素尺寸发生变化时执行回调。浏览器在开始观察时也会报告一次尺寸，因此元素挂载后回调会立即执行一次。

## 接口

```ts
function useResizeObserver<Element extends HTMLElement>(
  options: Object
): (element: Element | null) => void;
```

### 参数

<Interface
  required
  name="options"
  type="Object"
  description="选项对象。"
  :nested="[
    {
      name: 'options.onResize',
      type: '(entry: ResizeObserverEntry) => void',
      required: true,
      description:
        '元素尺寸发生变化时执行的回调函数。你可以读取 <code>entry.contentRect</code>、<code>entry.borderBoxSize</code> 或 <code>entry.contentBoxSize</code> 来获取新的尺寸。',
    },
    {
      name: 'options.box',
      type: '\'content-box\' | \'border-box\' | \'device-pixel-content-box\'',
      required: false,
      description:
        '要观察其尺寸变化的盒模型。省略时，浏览器使用 <code>\'content-box\'</code>。如果浏览器不支持传入的值，则会改用 <code>\'content-box\'</code> 观察元素。',
    },
  ]"
/>

### 返回值

<Interface
  name=""
  type="(element: Element | null) => void"
  description="一个用于设置元素的函数。将其附加到 <code>ref</code> 属性上，每当元素的尺寸发生变化时，<code>onResize</code> 就会被执行。"
/>

## 示例

```tsx
import { useState } from 'react';
import { useResizeObserver } from 'react-simplikit';

function Component() {
  const [width, setWidth] = useState(0);
  const ref = useResizeObserver<HTMLDivElement>({
    onResize: entry => {
      setWidth(entry.contentRect.width);
    },
  });

  return <div ref={ref}>Width: {width}px</div>;
}
```
