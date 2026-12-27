# react-simplikit への貢献

`react-simplikit` には誰でも貢献できます。このガイドでは、受け入れる実装の範囲、コードが従うルール、変更がリリースされるまでの流れを説明します。

## 貢献の範囲 {#scope}

`react-simplikit` は、次の 2 種類の実装を受け入れます。

- ブラウザ、サーバーサイドレンダリング、React Native を含む、あらゆる React 環境で動作するフック、コンポーネント、ユーティリティ
- オンスクリーンキーボード、セーフエリアインセット、ビジュアルビューポートのように、ブラウザとモバイル Web に固有の問題を解決するフックとユーティリティ

React のライフサイクルに干渉する実装や、他のライブラリに依存する実装は受け入れません。理由は[設計原則](./intro.md#design-principles)で説明しています。

## 貢献の手順 {#steps}

1. [スキャフォールディングコマンド](#scaffolding)でファイルを作成します。
2. [実装ルール](#implementation-rules)に従って実装を書き、`packages/react-simplikit/src/index.ts` からエクスポートします。
3. カバレッジ 100% を保つように[テスト](#tests)を書きます。
4. [JSDoc](#jsdoc) を書き、そこから英語のドキュメントを生成します。
5. 公開パッケージに影響する変更であれば、[changeset](#changeset) を追加します。
6. PR を作成します。

ガイドや翻訳を修正するときは、そのページを編集して PR を作成してください。英語の API ページは自動生成されるため、代わりに [JSDoc](#jsdoc) を修正してください。

## スキャフォールディング {#scaffolding}

次のコマンドは、実装に必要な基本ファイルを作成します。

```bash
yarn run scaffold <name> --type <type>
```

- `name`: 実装の名前です。
- `type`: `component`、`hook`、`util` のいずれかです。オプションは `--t c`、`--t h`、`--t u` と短く書けます。

たとえば `yarn run scaffold useButton --type hook` を実行すると、`packages/react-simplikit/src/hooks/useButton` に `useButton.ts`、`useButton.spec.ts`、`index.ts` が作成されます。

## 実装ルール {#implementation-rules}

[設計原則](./intro.md#design-principles)をコードに適用するためのルールです。

### 引数 {#arguments}

値と、依存配列を伴うコールバックは、React 自身のフックと同じように位置引数で受け取ります。それ以外はオプションオブジェクトにまとめるため、オプションを追加しても破壊的変更になりません。

| フックが受け取るもの   | 形                                                 | 例                                                    |
| ---------------------- | -------------------------------------------------- | ----------------------------------------------------- |
| 値                     | 値、オプションオブジェクトの順                     | `useDebouncedValue(query, { debounceMs: 300 })`       |
| コールバックだけ       | オプションオブジェクト 1 つ                        | `useInterval({ onTick, delayMs: 1000 })`              |
| コールバックと依存配列 | コールバック、依存配列、オプションオブジェクトの順 | `useConditionalEffect(effect, [page], { condition })` |

### 戻り値 {#return-values}

| フックが返すもの                                             | 形                 | 例                  |
| ------------------------------------------------------------ | ------------------ | ------------------- |
| 1 つの値                                                     | 値そのもの         | `useDebouncedValue` |
| 状態と 1 つのアクション                                      | `[state, action]`  | `useToggle`         |
| 状態と 2 つ以上のアクション                                  | `[state, actions]` | `useBooleanState`   |
| それ以外の結果、または今後フィールドが増える可能性のある結果 | オブジェクト       | `useKeyboardHeight` |

アクションが 2 つ以上あるときは、`const [open, { setTrue, setFalse }] = useBooleanState(false)` のように 1 つのオブジェクトにまとめます。

### React と TypeScript {#react-and-typescript}

- 名前付きエクスポートだけを使います。
- 型はできるだけ TypeScript に推論させ、`any` は使いません。呼び出し側から渡される関数のパラメータの型には、`src/_internal/types.ts` の `CallerTypedArgs` を使います。
- `useEffect` には名前付き関数を渡します。エフェクトがイベントを購読したりタイマーを開始したりする場合は、クリーンアップ関数を返します。

### サーバーサイドレンダリング {#server-rendering}

サーバーには `window` がなく、クライアントの最初のレンダリング結果がサーバーの HTML と異なると、ハイドレーションのミスマッチが起きます。ハイドレーションが終わるまで固定の値を返すように、次のどちらかの方法で実装してください。

- 現在の値を同期的に読み取れて、その変更を購読できる場合は、`useSyncExternalStore` を使い、サーバースナップショットから固定の値を返します。`useMediaQuery` はこの方法を使っています。
- それ以外の場合は、固定の値から始めてエフェクトの中で更新します。`useVisualViewport` はこの方法を使っています。

```ts
const [state, setState] = useState(FIXED_INITIAL_VALUE);

useEffect(function syncBrowserState() {
  setState(readBrowserApi());
}, []);
```

### ブラウザとモバイル Web {#browsers-and-mobile-web}

- `scroll` や `resize` のように頻繁に発生するイベントはスロットリングし、値が変わっていなければ更新をスキップします。
- 緊急でない更新には `startTransition` を使います。
- ハンドラーが `preventDefault` を呼ばない場合は、パッシブイベントリスナーとして登録します。
- 1 つのプラットフォームだけに対応するのではなく、プラットフォーム間の違いを処理します。たとえばオンスクリーンキーボードが開くと、iOS Safari ではビジュアルビューポートが縮むだけでなく位置もずれることがありますが、Android Chrome ではデフォルトで縮むだけです。
- jsdom ではビジュアルビューポートとオンスクリーンキーボードを再現できないため、iOS Safari と Android Chrome の実機でもテストしてください。

## テスト {#tests}

すべての実装にテストが必要で、カバレッジは 100% を保たなければなりません。すべての分岐と早期リターン、すべてのエフェクトのクリーンアップ関数をテストしてください。

```bash
yarn test:coverage
```

フックとコンポーネントには、サーバーでレンダリングするテストも必要です。`renderHookSSR.serverOnly` と `renderSSR.serverOnly` は `window` と `document` がない環境でレンダリングするため、レンダリング中にブラウザ API を読み取るとテストが失敗します。

```tsx
it('is safe on server side rendering', () => {
  const result = renderHookSSR.serverOnly(() => useToggle(true));
  const [isOn] = result.current;

  expect(isOn).toBe(true);
});

it('is safe on server side rendering', () => {
  renderSSR.serverOnly(() => <Component>Test Content</Component>);

  expect(screen.getByText('Test Content')).toBeInTheDocument();
});
```

コンポーネントの場合、`await renderSSR(() => <Component />)` は HTML にレンダリングしたあと、その HTML をハイドレーションします。ハイドレーションに失敗すると、テストも失敗します。どちらの処理も `window` がある環境で実行されるため、`window` の有無を確認するコードが原因のミスマッチは検出できません。

## JSDoc {#jsdoc}

英語の API ドキュメントは [JSDoc](https://jsdoc.app/) から生成されるため、別に書く必要はありません。JSDoc を英語で書いて次のコマンドを実行し、生成された結果を PR に含めてコミットしてください。

```bash
yarn docs:gen <name>
```

翻訳は別に管理しています。翻訳がないページは、案内とともに英語で表示されます。

::: warning
JSDoc が次のルールに従っていないと、CI が失敗することがあります。
:::

| タグ           | 使う場面                           | 形式                                                                                        |
| -------------- | ---------------------------------- | ------------------------------------------------------------------------------------------- |
| `@description` | 常に                               | 実装の役割                                                                                  |
| `@example`     | 常に                               | 使い方を示すコード                                                                          |
| `@param`       | パラメータがあるとき               | `@param {<型>} <名前> - <説明>`<br>任意のパラメータは `[<名前>]` のように名前を角括弧で囲む |
| `@returns`     | 戻り値があるとき                   | `@returns {<型>} <説明>`                                                                    |
| `@deprecated`  | API が非推奨のとき                 | 代わりの API と移行方法                                                                     |
| `@no-docs`     | API にドキュメントページがないとき | タグのみ                                                                                    |

### オブジェクトのパラメータ {#object-parameters}

オブジェクト自体と、その各プロパティに `@param` タグを書きます。説明の下にリストを追加するには、各項目を `-` ではなく `--` で始めます。

```ts
/**
 * @param {string} name - Name of the user.
 * @param {Object} [paymentMethod] - Payment information of the user.
 * @param {string} paymentMethod.type - Payment method.
 * @param {string} [paymentMethod.number] - Card or account number.
 *   -- Card or account number without `-`.
 *   -- If the number is a card number, it should be 15 or 16 digits.
 */
```

### オブジェクトとタプルの戻り値 {#object-and-tuple-return-values}

各メンバーを 1 行ずつ説明します。メンバーのフィールドを説明するには、行を `:` で始めます。

```ts
/**
 * @returns {[Object, () => void]} A tuple containing:
 * - obj `Object` - An object containing:
 *   : label `string` - The label of the input.
 *   : value `string` - The value of the input.
 * - onChange `() => void` - A function to update the value.
 */
```

### 非推奨の API {#deprecated-apis}

代わりの API のページへのリンクを書きます。非推奨の API のページは残り、`@deprecated` に書いた内容が警告として表示されます。

```ts
/**
 * @deprecated Use [`useNew`](https://react-simplikit.slash.page/hooks/useNew) instead.
 */
```

名前の変更後に残している旧名のように、専用のページが不要な API には `@no-docs` も追加します。

```ts
/**
 * @no-docs
 * @deprecated Use `useNew` instead.
 */
```

## Changeset {#changeset}

Changeset は、変更によるバージョンの上げ方と changelog の内容を記録するファイルです。公開パッケージに影響する変更であれば次のコマンドで作成し、生成されたファイルを PR に含めてコミットしてください。

```bash
yarn changeset
```

変更の種類を選び、短い要約を書きます。

- `patch`: バグ修正や小さな変更
- `minor`: 後方互換性を保つ新機能
- `major`: 破壊的変更

どの種類を選べばよいかわからない場合は、メンテナーに相談してください。

## リリース {#release}

リリースは自動化されています。

1. changeset を含む PR が `main` にマージされると、バージョンを更新する PR が作成されます。
2. その PR がマージされると、新しいバージョンが npm に公開されます。

結果は [GitHub Actions](https://github.com/toss/react-simplikit/actions) で確認できます。
