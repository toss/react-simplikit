# useBodyScrollLock

`useBodyScrollLock` は、コンポーネントがマウントされている間、body のスクロールをロックする React フックです。
マウント時に自動でロックし、アンマウント時に解除します。
モーダルやドロワーなど、背後のページのスクロールを防ぐ必要があるオーバーレイコンポーネントに便利です。

## インターフェース

```ts
function useBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
```

### パラメータ

<Interface
  name="options"
  type="EnableBodyScrollLockOptions"
  description="ロックのオプションです。"
  :nested="[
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

### スクロールバーが消えてもページがずれないようにする

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
  return <div className="modal">Modal content</div>;
}
```

### 複数のモーダルで一度だけロックするパターン

```tsx
// 重なり合う各モーダルではなく、親で一度だけロックします
function BodyScrollLock() {
  useBodyScrollLock();
  return null;
}

function App() {
  const hasModal = showModal1 || showModal2;

  return (
    <>
      {hasModal && <BodyScrollLock />}
      {showModal1 && <Modal1 />}
      {showModal2 && <Modal2 />}
    </>
  );
}
```

## 注意点

- **SSR の安全性**：ロックはクライアントでのみ実行される `useEffect` 内で適用されるため、サーバーサイドレンダリングでも安全に使えます。
- **自動クリーンアップ**：コンポーネントのアンマウント時にロックを解除します。
- **複数のモーダル**：複数のモーダルが重なる場合は、競合を避けて一貫した動作を保つために、各モーダルではなく親で一度だけロックします。
- **スクロールバーの余白**: `reserveScrollbarGap` を有効にすると、ロック中は `body` の `padding-right` がスクロールバーの幅だけ増え、解除すると以前のインライン値に戻ります。スクロールバーのために `body` へ自前で padding を指定しているページでは、余白が二重にならないようオフのままにしてください。`position: fixed` の要素は動かしません。
- **ロックの仕組み**：`enableBodyScrollLock` は `body` をその場に固定し（`position: fixed` と `overflow: hidden`）、スクロール位置を data 属性に保存します。`disableBodyScrollLock` はロック前に `body` にあったインラインスタイルを元に戻します（ロック中に他のコードが変更したスタイルはそのままにします）。ルート要素（`html`）に `scroll-behavior: smooth` が指定されていても、保存したスクロール位置へすぐに戻ります。
