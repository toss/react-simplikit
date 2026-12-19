# useBodyScrollLock

`useBodyScrollLock` は、コンポーネントがマウントされている間、body のスクロールをロックする React フックです。
マウント時に自動でロックし、アンマウント時に解除します。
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
    {
      name: 'options.reserveScrollbarGap',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'ロック中、スクロールバーの幅を body の <code>padding-right</code> として保持し、スクロールバーが消えてもページが横にずれないようにします。',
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

### スクロールバーが消えてもページがずれないようにする

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
  return <div className="modal">Modal content</div>;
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
- **自動クリーンアップ**：コンポーネントのアンマウント時にロックを解除します。
- **複数のモーダル**：このフックでロックしているコンポーネントが同時に複数ある場合、最後のロックが解除されるまで `body` はロックされたままです。ロックを数えるのはこのフックだけなので、`disableBodyScrollLock` を直接呼び出すと、残っているロックに関係なく `body` のロックが解除されます。
- **スクロールバーの余白**: `reserveScrollbarGap` を有効にすると、ロック中は `body` の `padding-right` がスクロールバーの幅だけ増え、解除すると以前のインライン値に戻ります。`scrollbar-gutter: stable` のように、ロック中もスクロールバーの余白が残るページでは何も追加しません。スクロールバーのために `body` へ自前で padding を指定しているページでは、余白が二重にならないようオフのままにしてください。`position: fixed` の要素は動かしません。
- **ロックの仕組み**：`enableBodyScrollLock` は `body` をその場に固定し（`position: fixed` と `overflow: hidden`）、スクロール位置を data 属性に保存します。`disableBodyScrollLock` はロック前に `body` にあったインラインスタイルを元に戻します（ロック中に他のコードが変更したスタイルはそのままにします）。ルート要素（`html`）に `scroll-behavior: smooth` が指定されていても、保存したスクロール位置へすぐに戻ります。
