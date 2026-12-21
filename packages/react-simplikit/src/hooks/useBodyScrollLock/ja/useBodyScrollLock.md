# useBodyScrollLock

`useBodyScrollLock` は、コンポーネントがマウントされている間、body のスクロールをロックする React フックです。
マウント時に自動でロックし、アンマウント時に解除します。
モーダルやドロワーなど、背後のページのスクロールを防ぐ必要があるオーバーレイコンポーネントに便利です。

## インターフェース

```ts
function useBodyScrollLock(): void;
```

### パラメータ

この関数はパラメータを受け取りません。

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
- **複数のモーダル**：このフックを使うコンポーネントが同時に複数マウントされている場合、最後の 1 つがアンマウントされるまで `body` はロックされたままです。ロックを数えるのはこのフックだけです。`enableBodyScrollLock` や `disableBodyScrollLock` の直接呼び出しは数えないため、`disableBodyScrollLock` を直接呼び出すと、フックによるロックが残っていても `body` のロックは解除されます。
- **ロックの仕組み**：`enableBodyScrollLock` は `body` をその場に固定し（`position: fixed` と `overflow: hidden`）、スクロール位置を data 属性に保存します。`disableBodyScrollLock` はロック前に `body` にあったインラインスタイルを元に戻します（ロック中に他のコードが変更したスタイルはそのままにします）。ルート要素（`html`）に `scroll-behavior: smooth` が指定されていても、保存したスクロール位置へすぐに戻ります。
