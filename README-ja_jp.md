![react-simplikit](./public/images/og.png)

# react-simplikit &middot; [![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE) [![codecov](https://codecov.io/gh/toss/react-simplikit/graph/badge.svg?token=RHVOZ3J3TU)](https://codecov.io/gh/toss/react-simplikit) [![Discord Badge](https://discord.com/api/guilds/1281071127052943361/widget.png?style=shield)](https://discord.gg/vGXbVjP2nY)

[English](./README.md) | [한국어](./README-ko_kr.md) | 日本語 | [简体中文](./README-zh_hans.md) | [Español](./README-es.md)

堅牢なアプリケーションを構築するための、軽量で依存関係のない React ユーティリティ集です。

## パッケージ

| パッケージ                                       | 説明                                                                                                                                     | バージョン                                                                                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [react-simplikit](./packages/react-simplikit)    | React のフック、コンポーネント、ユーティリティ: 状態とロジック、ブラウザイベント、モバイル Web（キーボード、セーフエリア、ビューポート） | [![npm](https://img.shields.io/npm/v/react-simplikit.svg)](https://www.npmjs.com/package/react-simplikit)                     |
| [@react-simplikit/codemods](./packages/codemods) | `react-simplikit` のアップグレードに合わせてコードベースを書き換える codemod                                                             | [![npm](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods) |

## 特長

- **依存関係ゼロ** - 非常に軽量
- **100% TypeScript** - 完全な型安全性
- **100% テストカバレッジ** - 信頼性と安定性
- **SSR 安全** - Next.js などの SSR フレームワークで動作
- **ツリーシェイキング対応** - 使用するものだけがバンドルされる

## インストール

```bash
npm install react-simplikit
```

## クイックスタート

`useDebouncedCallback` を使うと、ユーザーが入力を止めてから 300 ms 後に検索関数を呼び出せます。この例の `searchAPI` は、アプリケーション側で用意する検索関数です。

```tsx
import { useState } from 'react';
import { useDebouncedCallback } from 'react-simplikit';

function SearchInput() {
  const [query, setQuery] = useState('');

  const debouncedSearch = useDebouncedCallback({
    callback: (value: string) => {
      // 実際の API 呼び出し
      searchAPI(value);
    },
    debounceMs: 300,
  });

  return (
    <input
      value={query}
      onChange={e => {
        setQuery(e.target.value);
        debouncedSearch(e.target.value);
      }}
      placeholder="検索キーワードを入力"
    />
  );
}
```

コンポーネントがアンマウントされると、保留中の呼び出しは自動的にキャンセルされます。検索関数に最後に渡した値と同じ値は、再度渡されません。

### 固定要素をオンスクリーンキーボードの上に保つ

`useAvoidKeyboard` が返すスタイルを適用すると、オンスクリーンキーボードが開いたときに固定された入力欄をキーボードの上に移動できます。

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();

  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, ...style }}>
      <input type="text" placeholder="メッセージを入力..." />
    </div>
  );
}
```

## AI 連携

付属のエージェントスキルを使うと、AI コーディングアシスタントが既存のフック、コンポーネント、ユーティリティを探し、import と SSR のルールを確認するのに役立ちます。

```bash
npx skills add toss/react-simplikit --skill react-simplikit
```

設定方法は [AI 連携ガイド](https://react-simplikit.slash.page/ja/ai-integration.html)をご覧ください。エージェントは [llms.txt](https://react-simplikit.slash.page/llms.txt) からも API ドキュメントを探せます。

## ドキュメント

解決したい問題に合うフックは [用途別の使い方](https://react-simplikit.slash.page/ja/use-cases.html) で探せます。

詳しいドキュメントは [react-simplikit.slash.page](https://react-simplikit.slash.page/ja) をご覧ください。

## リポジトリ構成

```
packages/
├── react-simplikit/    # ライブラリ本体
├── codemods/           # @react-simplikit/codemods
└── plugin/             # AI コーディングアシスタント向けのエージェントスキル
```

## 貢献ガイド

どなたからの貢献も歓迎します！貢献ガイドをご確認ください。

[CONTRIBUTING](./.github/CONTRIBUTING.md)

## ライセンス

MIT © Viva Republica, Inc. 詳しくは [LICENSE](./LICENSE) を参照してください。

<a title="Toss" href="https://toss.im">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://static.toss.im/logos/png/4x/logo-toss-reverse.png">
    <img alt="Toss" src="https://static.toss.im/logos/png/4x/logo-toss.png" width="100">
  </picture>
</a>
