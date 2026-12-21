# useBodyScrollLock

`useBodyScrollLock` は、コンポーネントがマウントされていて `enabled` が `true` の間、body のスクロールをロックする React フックです。
モーダルやドロワーなど、背後のページのスクロールを防ぐ必要があるオーバーレイコンポーネントに便利です。

## インターフェース

```ts
function useBodyScrollLock(options?: Object): void;
```

### パラメータ

<Interface
  name="options"
  type="Object"
  description="スクロールロックのオプション。"
  :nested="[
    {
      name: 'options.enabled',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        'body のスクロールをロックするかどうかです。<code>false</code> にすると、コンポーネントをアンマウントしなくてもロックを解除します。',
    },
  ]"
/>

### 戻り値

この関数は値を返しません。

## 使用例

### 基本的な使い方

```tsx
function Modal() {
  useBodyScrollLock();
  return <div className="modal">Modal content</div>;
}
```

### マウントされたままのオーバーレイ

```tsx
function Drawer({ isOpen }: { isOpen: boolean }) {
  useBodyScrollLock({ enabled: isOpen });
  return (
    <aside className={isOpen ? 'drawer open' : 'drawer'}>Drawer content</aside>
  );
}
```

### ネストしたモーダル

```tsx
// オーバーレイはそれぞれ個別にロックします。ダイアログを閉じても、モーダルが開いている間は body のロックが保たれます
function Modal() {
  useBodyScrollLock();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="modal">
      <button onClick={() => setConfirming(true)}>Delete</button>
      {confirming && <ConfirmDialog onClose={() => setConfirming(false)} />}
    </div>
  );
}

function ConfirmDialog({ onClose }: { onClose: () => void }) {
  useBodyScrollLock();
  return <button onClick={onClose}>Cancel</button>;
}
```

## 注意点

- **SSR の安全性**：ロックはクライアントでのみ実行される `useEffect` 内で適用されるため、サーバーサイドレンダリングでも安全に使えます。
- **自動クリーンアップ**：コンポーネントがアンマウントされたとき、または `enabled` が `false` になったときにロックを解除します。
- **複数のモーダル**：このフックでロックしているコンポーネントが同時に複数ある場合、最後のロックが解除されるまで `body` はロックされたままです。ロックを数えるのはこのフックだけなので、`disableBodyScrollLock` を直接呼び出すと、残っているロックに関係なく `body` のロックが解除されます。
- **ロックの仕組み**：`enableBodyScrollLock` は `body` をその場に固定し（`position: fixed` と `overflow: hidden`）、スクロール位置を data 属性に保存します。`disableBodyScrollLock` はロック前に `body` にあったインラインスタイルを元に戻します（ロック中に他のコードが変更したスタイルはそのままにします）。ルート要素（`html`）に `scroll-behavior: smooth` が指定されていても、保存したスクロール位置へすぐに戻ります。
