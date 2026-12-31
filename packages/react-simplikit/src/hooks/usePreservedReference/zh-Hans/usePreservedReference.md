# usePreservedReference

`usePreservedReference` 是一个 React Hook，当新值被认为与之前的值相等时，它会保留之前的引用。

## 接口

```ts
function usePreservedReference<T extends NotNullishValue>(
  value: T,
  options?: Object
): T;
```

### 参数

<Interface
  required
  name="value"
  type="T"
  description="要维持引用的值。如果状态值在比较后发生了变化，它返回一个新的引用。"
/>

<Interface
  name="options"
  type="Object"
  description="选项对象。"
  :nested="[
    {
      name: 'options.equalityFn',
      type: '(a: T, b: T) => boolean',
      required: false,
      description:
        '一个用于判断两个值是否相等的可选函数。默认情况下，它使用 <code>JSON.stringify</code> 进行比较。<code>JSON.stringify</code> 无法检测函数、<code>Map</code> 或 <code>Set</code> 的变化，因此对于包含它们的值，请传入你自己的比较函数。',
    },
  ]"
/>

### 返回值

<Interface
  name=""
  type="T"
  description="如果该值与之前的值被认为是相等的，则返回相同的引用，否则返回一个新的引用。"
/>

## 示例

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
