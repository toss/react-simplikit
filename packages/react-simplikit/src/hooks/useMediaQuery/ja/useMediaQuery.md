# useMediaQuery

`useMediaQuery` は、ドキュメントが CSS メディアクエリに一致するかどうかを返す React フックです。
結果が変わったときだけ再レンダリングするため、`resize` イベントのたびにウィンドウサイズを比較する方法よりも低コストです。
画面サイズごとに異なるコンポーネントを表示する、タッチデバイスだけで動くインタラクションを加える、`prefers-reduced-motion` に従うアニメーションを作るなど、結果によってレンダリングや実行の内容が変わる場合に使用します。スタイルを変えるだけなら CSS を使ってください。

## インターフェース

```ts
function useMediaQuery(query: string, options?: UseMediaQueryOptions): boolean;
```

### パラメータ

<Interface
  required
  name="query"
  type="string"
  description="一致を確認するメディアクエリです。例：<code>'(max-width: 768px)'</code>"
/>

<Interface
  name="options"
  type="UseMediaQueryOptions"
  description="フックのオプションです。"
  :nested="[
    {
      name: 'options.defaultValue',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'クエリを評価できない場合に返す値です。サーバーサイドレンダリング中、ハイドレーション中、<code>window.matchMedia</code> がない環境が該当します。',
    },
  ]"
/>

### 戻り値

<Interface
  name=""
  type="boolean"
  description="ドキュメントが現在メディアクエリに一致していれば <code>true</code>、そうでなければ <code>false</code> です。"
/>

## 使用例

### 画面サイズごとに異なるコンポーネントを表示する

```tsx
import { useMediaQuery } from 'react-simplikit';

function Menu() {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return isMobile ? <BottomSheetMenu /> : <DropdownMenu />;
}
```

### モーション軽減の設定に従う

```tsx
import { useMediaQuery } from 'react-simplikit';

function Confetti() {
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
    { defaultValue: true }
  );

  if (prefersReducedMotion) {
    return null;
  }

  return <ConfettiAnimation />;
}
```

## 注意点

- **SSR の安全性**：サーバーでのレンダリングとハイドレーション時のレンダリングはどちらも `defaultValue` を返すため、マークアップは常に一致します。ハイドレーションの直後に実際の値へ切り替わります。
- **後からのマウントではちらつきなし**：ハイドレーション後にマウントされるコンポーネントや、クライアントのみのアプリでは、最初のレンダリングから実際の値を返します。
