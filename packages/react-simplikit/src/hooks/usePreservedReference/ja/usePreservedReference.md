# usePreservedReference

`usePreservedReference` は、新しい値が前の値と等しいと判定される限り、前の参照を維持する React フックです。

## インターフェース

```ts
function usePreservedReference<T extends NotNullishValue>(
  value: T,
  options?: Object
): T;
```

### パラメータ

<Interface
  required
  name="value"
  type="T"
  description="参照を維持する値。比較の結果、状態の値が変わっていれば、新しい参照を返します。"
/>

<Interface
  name="options"
  type="Object"
  description="オプションオブジェクト。"
  :nested="[
    {
      name: 'options.equalityFn',
      type: '(a: T, b: T) => boolean',
      required: false,
      description:
        '2 つの値が等しいかを判定する省略可能な関数。デフォルトでは <code>JSON.stringify</code> で比較します。<code>JSON.stringify</code> では、関数や <code>Map</code>、<code>Set</code> の変化を検出できないため、これらを含む値には独自の比較関数を渡してください。',
    },
  ]"
/>

### 戻り値

<Interface
  name=""
  type="T"
  description="値が前の値と等しいと判定された場合は同じ参照を返し、それ以外の場合は新しい参照を返します。"
/>

## 使用例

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
