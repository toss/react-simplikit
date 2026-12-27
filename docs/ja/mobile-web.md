# モバイル Web

モバイル Web 環境でよくある UI の課題を解決する React フックとユーティリティを紹介します。

## なぜこれらのフックなのか

モバイル Web 開発には、デスクトップにはない課題があります。それぞれの課題に対応する API が `react-simplikit` にあります。

| 課題                                                         | 使うもの                                                                                           |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 下部に固定した要素がオンスクリーンキーボードに隠れる         | [useAvoidKeyboard](/ja/hooks/useAvoidKeyboard)                                                     |
| キーボードの高さや表示状態を読み取る                         | [useKeyboardHeight](/ja/hooks/useKeyboardHeight)、[isKeyboardVisible](/ja/utils/isKeyboardVisible) |
| シートやモーダルが開いている間 body のスクロールをロックする | [useBodyScrollLock](/ja/hooks/useBodyScrollLock)                                                   |
| ノッチとホームインジケーターを避ける                         | [useSafeAreaInset](/ja/hooks/useSafeAreaInset)、[getSafeAreaInset](/ja/utils/getSafeAreaInset)     |
| ユーザーが実際に見ている領域を追跡する                       | [useVisualViewport](/ja/hooks/useVisualViewport)                                                   |
| スクロール方向に応じてヘッダーを表示・非表示にする           | [useScrollDirection](/ja/hooks/useScrollDirection)                                                 |
| ネットワーク接続に合わせてコンテンツを調整する               | [useNetworkStatus](/ja/hooks/useNetworkStatus)                                                     |
| ページがバックグラウンドに移ったら処理を止める               | [usePageVisibility](/ja/hooks/usePageVisibility)                                                   |
| プラットフォームで分岐する                                   | [isIOS](/ja/utils/isIOS)、[isAndroid](/ja/utils/isAndroid)                                         |

どの項目も `react-simplikit` からの名前付きインポートで、[リファレンス](/ja/reference)には他の項目と並んで掲載されています。

## クイックスタート

```bash
npm install react-simplikit
```

### CTA ボタンの例

下部固定ボタンをキーボードの上に表示する例です。

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```

### チャット入力欄の例

チャットの入力欄をキーボードの上に表示する例です。

```tsx
import { useState } from 'react';
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();
  const [message, setMessage] = useState('');

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        display: 'flex',
        gap: '8px',
        padding: '12px',
        ...style,
      }}
    >
      <input
        type="text"
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder="Type a message..."
        style={{ flex: 1 }}
      />
      <button>Send</button>
    </div>
  );
}
```

### キーボードの上に余白を追加する

`safeAreaBottom` を指定すると、キーボードが開いている間、要素をさらに上へ移動できます。キーボードが非表示のときは適用されないため、要素がホームインジケーターと重ならないようにするには [useSafeAreaInset](/ja/hooks/useSafeAreaInset) を使用してください。

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard({ safeAreaBottom: 34 });

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```
