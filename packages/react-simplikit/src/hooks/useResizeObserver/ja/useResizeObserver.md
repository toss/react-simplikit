# useResizeObserver

`useResizeObserver` は、指定した DOM 要素のサイズ変化を検出する React フックです。
`ResizeObserver` API を使用して、要素のサイズが変わるたびにコールバックを実行します。
ブラウザは監視の開始時にもサイズを一度通知するため、要素が設定された直後にもコールバックが実行されます。

## インターフェース

```ts
function useResizeObserver<Element extends HTMLElement>(
  options: Object
): (element: Element | null) => void;
```

### パラメータ

<Interface
  required
  name="options"
  type="Object"
  description="オプションオブジェクト。"
  :nested="[
    {
      name: 'options.onResize',
      type: '(entry: ResizeObserverEntry) => void',
      required: true,
      description:
        '要素のサイズが変わったときに実行されるコールバック関数です。<code>entry.contentRect</code>、<code>entry.borderBoxSize</code>、<code>entry.contentBoxSize</code> から新しいサイズを取得できます。',
    },
    {
      name: 'options.box',
      type: '\'content-box\' | \'border-box\' | \'device-pixel-content-box\'',
      required: false,
      description:
        'サイズ変化を監視する対象のボックスモデルです。省略した場合、ブラウザは <code>\'content-box\'</code> を使用します。ブラウザがサポートしていない値を指定した場合は、代わりに <code>\'content-box\'</code> で監視します。',
    },
  ]"
/>

### 戻り値

<Interface
  name=""
  type="(element: Element | null) => void"
  description="要素を設定する関数です。この関数を <code>ref</code> 属性に指定すると、要素のサイズが変わるたびに <code>onResize</code> が実行されます。"
/>

## 使用例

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
