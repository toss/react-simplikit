# usePageVisibilityEffect

문서의 가시성 상태 변화를 감지하고 콜백을 실행하는 리액트 훅이에요. v0에서는 이 훅의 이름이 `useVisibilityEvent`였어요. 이전 이름도 계속 동작하지만 deprecated 상태예요.

## 인터페이스

```ts
function usePageVisibilityEffect(options: object): void;
```

### 파라미터

<Interface
  required
  name="options"
  type="object"
  description="훅의 설정값이에요."
  :nested="[
    {
      name: 'options.onChange',
      type: '(visibilityState: \'visible\' | \'hidden\') => void',
      required: true,
      description:
        '가시성 상태가 변할 때 호출되는 함수예요. 현재 가시성 상태(\'visible\' 또는 \'hidden\')를 인자로 받아요.',
    },
    {
      name: 'options.immediate',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'true이면 마운트되자마자 현재 가시성 상태로 <code>onChange</code>를 호출해요.',
    },
  ]"
/>

### 반환 값

이 함수는 아무것도 반환하지 않아요.

## 예시

```tsx
import { usePageVisibilityEffect } from 'react-simplikit';

function Component() {
  usePageVisibilityEffect({
    onChange: visibilityState => {
      console.log(`Document is now ${visibilityState}`);
    },
  });

  return <p>가시성 변화는 콘솔을 확인해 주세요.</p>;
}
```
