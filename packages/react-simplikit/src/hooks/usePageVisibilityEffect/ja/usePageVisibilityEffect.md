# usePageVisibilityEffect

`usePageVisibilityEffect` は、ドキュメントの表示状態の変化を監視し、コールバックを呼び出す React フックです。
v0 では、このフックは `useVisibilityEvent` という名前でした。以前の名前も引き続き動作しますが、非推奨です。

## インターフェース

```ts
function usePageVisibilityEffect(options: object): void;
```

### パラメータ

<Interface
  required
  name="options"
  type="object"
  description="フックの設定。"
  :nested="[
    {
      name: 'options.onChange',
      type: '(visibilityState: \'visible\' | \'hidden\') => void',
      required: true,
      description:
        '表示状態が変わったときに呼び出す関数。現在の表示状態（\'visible\' または \'hidden\'）を引数として受け取ります。',
    },
    {
      name: 'options.immediate',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'true の場合、マウント時に現在の表示状態を渡して <code>onChange</code> をすぐに呼び出します。',
    },
  ]"
/>

### 戻り値

この関数は値を返しません。

## 使用例

```tsx
import { usePageVisibilityEffect } from 'react-simplikit';

function Component() {
  usePageVisibilityEffect({
    onChange: visibilityState => {
      console.log(`Document is now ${visibilityState}`);
    },
  });

  return <p>Check the console for visibility changes.</p>;
}
```
