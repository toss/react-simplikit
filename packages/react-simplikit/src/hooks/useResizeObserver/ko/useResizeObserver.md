# useResizeObserver

`useResizeObserver`는 특정 DOM 요소의 크기 변화를 감지하는 리액트 훅이에요. `ResizeObserver` API를 사용해 요소의 크기가 변경될 때마다 콜백을 실행해요. 브라우저는 관찰을 시작할 때도 크기를 한 번 알려주기 때문에, 요소가 연결된 직후에도 콜백이 실행돼요.

## 인터페이스

```ts
function useResizeObserver<Element extends HTMLElement>(
  options: Object
): (element: Element | null) => void;
```

### 파라미터

<Interface
  required
  name="options"
  type="Object"
  description="옵션 객체예요."
  :nested="[
    {
      name: 'options.onResize',
      type: '(entry: ResizeObserverEntry) => void',
      required: true,
      description:
        '요소의 크기가 변경될 때 실행되는 콜백 함수예요. <code>entry.contentRect</code>, <code>entry.borderBoxSize</code>, <code>entry.contentBoxSize</code>를 읽으면 새 크기를 알 수 있어요.',
    },
    {
      name: 'options.box',
      type: '\'content-box\' | \'border-box\' | \'device-pixel-content-box\'',
      required: false,
      description:
        '크기 변화를 관찰할 박스 모델이에요. 생략하면 브라우저가 <code>\'content-box\'</code>를 사용해요. 브라우저가 지원하지 않는 값을 전달하면 대신 <code>\'content-box\'</code>로 관찰해요.',
    },
  ]"
/>

### 반환 값

<Interface
  name=""
  type="(element: Element | null) => void"
  description="요소를 설정하는 함수예요. 이 함수를 <code>ref</code> 속성에 연결하면 요소의 크기가 변경될 때마다 <code>onResize</code>가 실행돼요."
/>

## 예시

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

  return <div ref={ref}>너비: {width}px</div>;
}
```
