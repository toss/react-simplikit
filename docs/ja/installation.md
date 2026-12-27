---
description: react-simplikit のインストール方法
---

# インストール

お好みのパッケージマネージャーを使って、[npm](https://npmjs.com/package/react-simplikit) から `react-simplikit` をインストールできます。

::: code-group

```sh [npm]
npm install react-simplikit
```

```sh [pnpm]
pnpm add react-simplikit
```

```sh [yarn]
yarn add react-simplikit
```

```sh [bun]
bun add react-simplikit
```

:::

## 要件

- React 18 または 19
- TypeScript 4.7 以上（推奨）

## 使い方

パッケージから直接フックを import してください。

```tsx
import { useToggle } from 'react-simplikit';
```

すべてのフックはツリーシェイキング対応なので、実際に使用するものだけがバンドルに含まれます。

完全な使用例は [用途別の使い方](/ja/use-cases)、ツールの一覧は [API リファレンス](/ja/reference) をご覧ください。

Claude Code や Codex を使う場合は、[react-simplikit プラグイン](/ja/ai-integration) をインストールしてください。ほかのコーディングエージェントではエージェントスキルを使えます。インストールすると、エージェントが自前で実装せずに `react-simplikit` から適切な API を選べるようになります。
