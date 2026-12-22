---
description: react-simplikit を v0 から v1 にアップグレードする方法
---

# v1 への移行

v1 では、フックのインターフェースを予測しやすく整理しました。ほとんどは機械的な変更なので、codemod が書き換えてくれます。

## 1. codemod を実行する

codemod の実行には Node.js 22 以降が必要です。未追跡のファイルを含め、`git status` に変更が 1 つでも表示されると codemod は停止するので、先に変更をコミットするか `git stash -u` を実行してください。まだ `@react-simplikit/mobile` を import している場合は、`npx @react-simplikit/codemods@latest mobile-to-root .` を実行し、表示される手順に従ってから、その結果をコミットしてください。

次に、プロジェクトのルートで `v0-to-v1` を実行します。

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

0.4.1 より前のバージョンからアップグレードする場合は、`--from 0.0.42` のように現在のバージョンを渡してください。これらのバージョンは一部のコールバックをより頻繁に実行していました。codemod がその動作を保つのは、バージョンが渡されたときだけです。

`--dry --print` を付けると、ファイルを書き換えずに変更内容だけを表示します。codemod は `react-simplikit` から import した呼び出しだけを書き換えます。

名前の変わったオプションを変数で渡している場合など、安全に書き換えられないコードはそのまま残し、ファイルと行番号とともに `REP` で始まる行に表示します。それらは手で直してください。namespace import から `const { useTimeout } = simplikit` のようにフックを取り出している場合など、いくつかの書き方は報告なしでスキップされます。一覧は [codemod の README](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1) にあります。codemod は v0 のコードに対して 1 回だけ実行してください。すでに手で v1 に合わせたコードを書き換えてしまうことがあります。

続いて、アップグレードしてください。v1 には React 18 または 19 が必要です。

```sh
npm install react-simplikit@1
```

そのあと、フォーマッター、型チェッカー、テストを実行してください。TypeScript では、v0 の形のまま残った呼び出しのほとんどを型チェッカーが検出します。

## 2. codemod が書き換えるもの

codemod は下の表の v0 のコードを v1 のコードに自動で書き換えます。

| 変更                                                                                                        | v0                                                                       | v1                                                                                     |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `useBooleanState` が `[value, actions]` を返す                                                              | `const [open, setTrue, setFalse, toggle] = useBooleanState()`            | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                      |
| `useStorageState` が `[value, actions]` を返す                                                              | `const [token, setToken, refresh] = useStorageState('token')`            | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`            |
| `useCounter` が `[value, actions]` を返す                                                                   | `const { count, increment } = useCounter(0)`                             | `const [count, { increment }] = useCounter(0)`                                         |
| `useInterval` が 1 つのオプションオブジェクトを受け取る                                                     | `useInterval(poll, 1000)`                                                | `useInterval({ onTick: poll, delayMs: 1000 })`                                         |
|                                                                                                             | `useInterval(poll, { delay: 1000, immediate: true })`                    | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                        |
| `useTimeout` が 1 つのオプションオブジェクトを受け取る                                                      | `useTimeout(close, 3000)`                                                | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                      |
| `useLongPress`、`useIntersectionObserver`、`usePreservedCallback` が 1 つのオプションオブジェクトを受け取る | `useLongPress(open, { delay: 500 })`                                     | `useLongPress({ onLongPress: open, delayMs: 500 })`                                    |
|                                                                                                             | `useIntersectionObserver(onIntersect)`                                   | `useIntersectionObserver({ onIntersect })`                                             |
|                                                                                                             | `usePreservedCallback(submit)`                                           | `usePreservedCallback({ callback: submit })`                                           |
| 値、またはコールバックと deps の後ろの引数がオプションオブジェクトに入る                                    | `useInputState('', trim)`                                                | `useInputState('', { transformValue: trim })`                                          |
|                                                                                                             | `usePrevious(user, isSameUser)`                                          | `usePrevious(user, { equalityFn: isSameUser })`                                        |
|                                                                                                             | `usePreservedReference(filters, isSame)`                                 | `usePreservedReference(filters, { equalityFn: isSame })`                               |
|                                                                                                             | `useOutsideClickEffect(element, close)`                                  | `useOutsideClickEffect(element, { onOutsideClick: close })`                            |
|                                                                                                             | `useDebouncedValue(query, 300)`                                          | `useDebouncedValue(query, { debounceMs: 300 })`                                        |
|                                                                                                             | `useThrottledValue(scrollY, 100)`                                        | `useThrottledValue(scrollY, { throttleMs: 100 })`                                      |
|                                                                                                             | `useConditionalEffect(effect, deps, isChanged)`                          | `useConditionalEffect(effect, deps, { condition: isChanged })`                         |
| 時間のオプション名が `Ms` で終わる                                                                          | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`         | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                          |
|                                                                                                             | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`           | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`                       |
|                                                                                                             | `<ImpressionArea timeThreshold={1000}>`                                  | `<ImpressionArea timeThresholdMs={1000}>`                                              |
|                                                                                                             | `useAvoidKeyboard({ transitionDuration: 300 })`                          | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                      |
| `useDebouncedCallback` と `useThrottledCallback` が `onChange` の代わりに `callback` を受け取る             | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`           | `useThrottledCallback({ callback: save, throttleMs: 500 })`                            |
| `useDebouncedCallback` と `useThrottledCallback` がラップする関数の型を受け取る                             | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })` | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })` |
| スロットルフックの `edges` が `leading` と `trailing` に変わる                                              | `useThrottle(fn, 100, { edges: ['leading'] })`                           | `useThrottle(fn, 100, { leading: true, trailing: false })`                             |
| `useDoubleClick` のオプション名が変わる                                                                     | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`       | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`               |

v0 の古いバージョンは一部のコールバックをその後のレンダリングでも再び実行していましたが、v1 は実行しません。`--from` でそのバージョンを渡すと、codemod は、この違いが影響しうる呼び出しに v0 の動作を保つコードを追加します。再実行が不要なら、追加されたコードを消して v1 の呼び出しだけに戻してください。

| 呼び出し                                                                       | 対象の v0     | v0 の実行タイミング                    | v1 の実行タイミング                        | codemod の処理                                      |
| ------------------------------------------------------------------------------ | ------------- | -------------------------------------- | ------------------------------------------ | --------------------------------------------------- |
| `immediate` と `enabled` を渡した `useInterval`                                | 0.0.51 より前 | `enabled` がオンになるたび             | `enabled` が初めてオンになったとき         | `enabled` の値を `immediate` にも渡す               |
| レンダリング中に作ったオプションオブジェクトを渡した `useIntersectionObserver` | 0.3.0 より前  | 要素が見えている間、レンダリングのたび | 表示状態またはオプションの値が変わったとき | `.bind(null)` でレンダリングごとに新しい ref を返す |
| `immediate` を渡した `useVisibilityEvent`                                      | 0.4.1 より前  | コールバックが変わるたび               | マウント時に 1 回                          | すぐに実行する部分を `useEffect` に移す             |

コールバックが変わらない場合や自身の状態を設定するだけの場合など、再実行しても結果が同じ呼び出しはそのまま残します。この方法で書き換えられない呼び出しは `REP` の行に表示します。

## 3. 手で確認すること

次の変更は、コードはそのままでも動作が変わります。そのため codemod では書き換えられません。

### ブラウザのフックが固定値から始まる

`useScrollDirection`、`useVisualViewport`、`useNetworkStatus`、`usePageVisibility`、`useSafeAreaInset` は、クライアントの最初のレンダリングでサーバーと同じ値を返し、ブラウザの値はマウント後に反映されます。最初のレンダリングでブラウザの値を読んでいたコードは、下の表の値を受け取るようになります。

| フック               | 最初のレンダリング                                |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState` が JSON の値を検査する

`serializer` と `deserializer` を渡さずに、`Date`、`Map`、`NaN`、関数を含むオブジェクトなど JSON で表せない値を設定すると、その値のパスを含むエラーを投げるようになりました。`defaultValue` もマウント時に同じように検査され、ストレージにすでに値がある場合も対象です。こうした値は `serializer` と `deserializer` の両方を渡して保存してください。この 2 つは必ず一緒に渡す必要があり、片方だけを渡すと型エラーになり、実行時には無視されます。状態の型も `Serializable<T>` から `T` に変わり、`defaultValue: null` を渡した `useStorageState<string | null>` の状態の型は `string` ではなく `string | null` になります。v1 の `refresh` は、保存された文字列が変わっていなくても値をデシリアライズし直します。

TypeScript では、型引数に `Date` のような型や別のファイルで宣言された型が含まれていると、codemod が v0 で使われていた `JSON.stringify` と `JSON.parse` を渡します。型引数のない呼び出しと、`NaN` になりうる数値は手で確認してください。

### `subscribeKeyboardHeight` がすぐにコールバックを呼ぶ

購読した直後にコールバックが 1 回実行されるようになりました。v0 と同じ動作にするには `immediate: false` を渡してください。codemod は、`immediate` を指定していない呼び出しごとに `REP` の行を表示します。新しい動作でよければ、呼び出しはそのままにしてください。

### `useDebouncedCallback` と `useThrottledCallback` が同じ値でも実行する

フックが最後にコールバックへ渡した値と同じ値で呼んでも、スキップしなくなりました。`setQuery` のような状態の setter は結果が変わりませんが、ログやリクエストを送る関数のように副作用のある関数は、同じ値でもう一度実行されます。スキップする動作に頼っていた場合は、その関数の中で値を比較してください。

### `usePrevious` が `Object.is` で比較する

`usePrevious` の既定の比較が `===` から `Object.is` に変わりました。`NaN` をもう一度レンダリングしても前の値を上書きしなくなり、`0` と `-0` の間で切り替わった場合も変更として扱います。

### `useGeolocation` がオプションの変更時に手動の watch を開始し直す

`startTracking()` で始めた watch は、`enableHighAccuracy`、`maximumAge`、`timeout` が変わると新しいオプションで開始し直すようになりました。`mountBehavior: 'watch'` はもともとこの動作です。

### `useImpressionRef` と `ImpressionArea` がエフェクトの再実行後に表示開始をもう一度通知する

`<Activity mode="hidden">` の中のように、状態を保ったままエフェクトだけがクリーンアップされて再実行されるとき、クリーンアップ時に終了を通知していれば、要素が再び見えたときに `onImpressionStart` がもう一度呼ばれるようになりました。

## 非推奨の名前

次の名前は v1 でもそのまま動作し、エディタに非推奨の表示が出るだけです。引数も変わりませんが、`useThrottle` の `edges` オプションだけは変わり、この書き換えは codemod が行います。都合のよいときに書き換えてください。

| 非推奨                     | 代わりに使う名前                                                     |
| -------------------------- | -------------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                    |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                            |
| `useDebounce`              | `useDebouncedCallback`<br>`useDebouncedState`<br>`useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`<br>`useThrottledState`<br>`useThrottledValue` |

`usePageVisibilityEffect`、`useDebouncedCallback`、`useThrottledCallback` はコールバックをオプションオブジェクトで受け取ります。たとえば `useVisibilityEvent(callback, { immediate: true })` は `usePageVisibilityEffect({ onChange: callback, immediate: true })` に、`useDebounce(search, 300)` は `useDebouncedCallback({ callback: search, debounceMs: 300 })` になります。

変更の全体は [v1.0.0 のロードマップ](https://github.com/toss/react-simplikit/issues/533)と[変更履歴](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md)で確認できます。
