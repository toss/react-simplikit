---
description: React を React らしく書くためのフック、コンポーネント、ユーティリティを紹介します。
---

# react-simplikit の紹介

`react-simplikit` は、**React を React らしく書く**ためのライブラリです。フック、コンポーネント、ユーティリティを提供します。

新しいパターンを持ち込まず、React がすでに備えているパターンに従います。タイマーやイベントリスナーの登録とクリーンアップのように繰り返し書くコードはライブラリが処理するため、コンポーネントには普段どおりの React コードだけが残ります。

## コードで比べる

次の例では、本の一覧を検索します。入力した内容はすぐに反映され、一覧は入力が 300 ミリ秒間止まると更新されます。1 つ目のタブは React だけを使ったコード、2 つ目のタブは `react-simplikit` を使ったコードです。

動作を確認するには、`<BookSearch />` をレンダリングして `React` と入力してください。Server Components を使うフレームワークでは、この例を Client Component（`'use client'`）に配置してください。

::: code-group

```tsx [without-react-simplikit.tsx]
import { useEffect, useState } from 'react';

const books = ['React Handbook', 'TypeScript Guide', 'CSS Patterns'];

function BookSearch() {
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState(query);

  useEffect(
    function debounceSearchQuery() {
      const timeoutId = setTimeout(() => setSearchQuery(query), 300);
      return () => clearTimeout(timeoutId);
    },
    [query]
  );

  const results = books.filter(book =>
    book.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div>
      <label>
        Search books
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      <p role="status">{results.length} results</p>
      <ul>
        {results.map(book => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </div>
  );
}
```

```tsx [with-react-simplikit.tsx]
import { useState } from 'react';
import { useDebouncedValue } from 'react-simplikit';

const books = ['React Handbook', 'TypeScript Guide', 'CSS Patterns'];

function BookSearch() {
  const [query, setQuery] = useState('');
  const searchQuery = useDebouncedValue(query, { debounceMs: 300 });

  const results = books.filter(book =>
    book.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div>
      <label>
        Search books
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      <p role="status">{results.length} results</p>
      <ul>
        {results.map(book => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </div>
  );
}
```

:::

[`useDebouncedValue`](/ja/hooks/useDebouncedValue) は、`query` を遅れて反映する値として `searchQuery` を宣言します。入力の状態は `useState` で管理したままです。フックはタイマーを管理し、コンポーネントがアンマウントされると保留中の更新をキャンセルします。

## 設計原則 {#design-principles}

`react-simplikit` のすべての API は、次の 4 つの原則に従います。

### React の書き方に沿う

API は、React 開発者が使い慣れた形で提供します。状態を管理するフックは `useState` のようにタプルを返し、コールバックと依存配列を受け取るフックは `useEffect` と同じ順序で受け取ります。

React のライフサイクルにも干渉しません。React 本来の動作をそのまま活用し、`useMount` や `useLifecycles` のようなフックは提供しません。

### 実装を小さく明確に保つ

各 API の役割は 1 つだけで、隠れたロジックはありません。動作を変更または拡張するときは、必要な動作をオプションとして渡します。たとえば `useIntersectionObserver` は交差の検出だけを行い、コールバックとしきい値は利用する側で指定します。

### あらゆる環境で安定して動作する

- **テスト**: すべての関数と分岐をテストし、テストカバレッジを 100% に保ちます。
- **サーバーサイドレンダリング**: サーバーで安全にレンダリングでき、ハイドレーションのミスマッチを避けるように設計しています。
- **ブラウザとデバイス**: iOS Safari と Android Chrome では、ビジュアルビューポートとオンスクリーンキーボードの情報の返し方が異なります。`window.visualViewport` のような API がない環境もあります。ブラウザの状態を読み取るフックはこうした違いに対応し、API がない場合は安全にフォールバックします。動作は実機でも検証しています。
- **型**: パラメータ、オプション、戻り値のすべてに型があります。実装コードでは `any` を使いません。ただし、`usePreservedCallback` のように関数を受け取る API では、渡された関数のパラメータの型だけが例外です。

### React だけに依存する

`react-simplikit` には、React への peer dependency 以外の依存関係がありません。ツリーシェイキングにも対応しているため、インポートしたものだけがバンドルに含まれます。

## 次のステップ

- [インストール](/ja/installation): プロジェクトに `react-simplikit` を追加します。
- [用途別の使い方](/ja/use-cases): 解決したい問題から API を探します。
- [API リファレンス](/ja/reference): すべてのフック、コンポーネント、ユーティリティを確認します。
- [貢献ガイド](/ja/contributing): 設計原則をコードに適用する方法を確認します。

ソースコードは [GitHub](https://github.com/toss/react-simplikit) で確認できます。
