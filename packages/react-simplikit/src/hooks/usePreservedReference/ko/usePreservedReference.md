# usePreservedReference

`usePreservedReference`는 새 값이 이전 값과 같다고 판단되는 동안 이전 참조를 유지하는 리액트 훅이에요.

## 인터페이스

```ts
function usePreservedReference<T extends NotNullishValue>(
  value: T,
  options?: Object
): T;
```

### 파라미터

<Interface
  required
  name="value"
  type="T"
  description="참조를 유지할 값이에요. 비교 결과 상태 값이 바뀌었으면 새로운 참조를 반환해요."
/>

<Interface
  name="options"
  type="Object"
  description="옵션 객체예요."
  :nested="[
    {
      name: 'options.equalityFn',
      type: '(a: T, b: T) => boolean',
      required: false,
      description:
        '두 값이 같은지 판단하는 선택적 함수예요. 기본적으로는 <code>JSON.stringify</code>로 비교해요. <code>JSON.stringify</code>는 함수, <code>Map</code>, <code>Set</code>의 변화를 감지하지 못하므로, 이런 값이 들어 있으면 비교 함수를 직접 전달하세요.',
    },
  ]"
/>

### 반환 값

<Interface
  name=""
  type="T"
  description="값이 이전 값과 같다고 판단되면 같은 참조를 반환하고, 그렇지 않으면 새로운 참조를 반환해요."
/>

## 예시

```tsx
import { usePreservedReference } from 'react-simplikit';
import { useState } from 'react';

function ExampleComponent() {
  const [state, setState] = useState({ key: 'value' });

  const preservedState = usePreservedReference(state);

  return <div>{preservedState.key}</div>;
}
```

```tsx
import { usePreservedReference } from 'react-simplikit';
import { useState } from 'react';

function ExampleComponent() {
  const [state, setState] = useState({ key: 'value' });

  const preservedState = usePreservedReference(state, {
    equalityFn: (a, b) => a.key === b.key,
  });

  return <div>{preservedState.key}</div>;
}
```
