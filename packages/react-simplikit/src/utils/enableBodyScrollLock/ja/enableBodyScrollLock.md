# enableBodyScrollLock

`enableBodyScrollLock` は、body のスクロールをロックするユーティリティ関数です。
固定配置を適用して body のスクロールを防ぎます。
モーダルやドロワーなどのオーバーレイコンポーネントを開く際に便利です。

SSR 環境でも安全に呼び出せます（サーバーでは何も行いません）。
ロックを解除するまで、繰り返し呼び出しても効果はありません。

## インターフェース

```ts
function enableBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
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

この関数は何も返しません。

## 使用例

```tsx
// モーダルが開いたとき
enableBodyScrollLock();

// モーダルが閉じたとき
disableBodyScrollLock();
```

### スクロールバーが消えてもページがずれないようにする

```tsx
enableBodyScrollLock({ reserveScrollbarGap: true });
```

## 注意点

- **スクロールバーの余白**: `reserveScrollbarGap` を有効にすると、ロック中は `body` の `padding-right` がスクロールバーの幅だけ増え、解除すると以前のインライン値に戻ります。`scrollbar-gutter: stable` のように、ロック中もスクロールバーの余白が残るページでは何も追加しません。スクロールバーのために `body` へ自前で padding を指定しているページでは、余白が二重にならないようオフのままにしてください。`position: fixed` の要素は動かしません。
