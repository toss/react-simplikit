---
description: react-simplikit を v0 から v1 にアップグレードする方法
---

# v1 への移行

v1 では、フックのインターフェースを予測しやすく整理しました。時間のオプション名には単位が付き、値、またはコールバックとその deps 以外の引数はすべてオプションオブジェクトで受け取り、状態を持つフックは `[value, actions]` を返します。ほとんどは機械的な変更なので、codemod が書き換えてくれます。

## 1. codemod を実行する

先に変更をコミットするか stash してから、プロジェクトのルートで実行します。

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

`--dry --print` を付けると、ファイルを書き換えずに変更内容だけを表示します。codemod は `react-simplikit` から import した呼び出しだけを書き換え、2 回実行しても何も変わりません。

まだ `@react-simplikit/mobile` を import している場合は、先に `npx @react-simplikit/codemods@latest mobile-to-root .` を実行してください。

名前の変わったオプションを変数で渡している場合など、安全に書き換えられないコードはそのまま残し、ファイルと行番号とともに `REP` で始まる行に表示します。それらを手で直してから、アップグレードしてください。v1 は React 18 と 19 に対応しています。

```sh
npm install react-simplikit@^1
```

## 2. codemod が書き換えるもの

| 変更                                                                                                        | v0                                                                      | v1                                                                          |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `useBooleanState` が `[value, actions]` を返す                                                              | `const [open, setTrue, setFalse, toggle] = useBooleanState()`           | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`           |
| `useStorageState` が `[value, actions]` を返す                                                              | `const [token, setToken, refresh] = useStorageState('token')`           | `const [token, { setValue: setToken, refresh }] = useStorageState('token')` |
| `useCounter` が `[value, actions]` を返す                                                                   | `const { count, increment } = useCounter(0)`                            | `const [count, { increment }] = useCounter(0)`                              |
| `useInterval` が 1 つのオプションオブジェクトを受け取る                                                     | `useInterval(poll, 1000)`                                               | `useInterval({ onTick: poll, delayMs: 1000 })`                              |
| `useTimeout` が 1 つのオプションオブジェクトを受け取る                                                      | `useTimeout(close, 3000)`                                               | `useTimeout({ onTimeout: close, delayMs: 3000 })`                           |
| `useLongPress`、`useIntersectionObserver`、`usePreservedCallback` が 1 つのオプションオブジェクトを受け取る | `useLongPress(open, { delay: 500 })`                                    | `useLongPress({ onLongPress: open, delayMs: 500 })`                         |
|                                                                                                             | `useIntersectionObserver(onIntersect, { threshold })`                   | `useIntersectionObserver({ onIntersect, threshold })`                       |
|                                                                                                             | `usePreservedCallback(submit)`                                          | `usePreservedCallback({ callback: submit })`                                |
| 値、またはコールバックと deps の後ろの引数がオプションオブジェクトに入る                                    | `useInputState('', trim)`                                               | `useInputState('', { transformValue: trim })`                               |
|                                                                                                             | `usePrevious(user, isSameUser)`                                         | `usePrevious(user, { equalityFn: isSameUser })`                             |
|                                                                                                             | `usePreservedReference(filters, isSame)`                                | `usePreservedReference(filters, { equalityFn: isSame })`                    |
|                                                                                                             | `useOutsideClickEffect(element, close)`                                 | `useOutsideClickEffect(element, { onOutsideClick: close })`                 |
|                                                                                                             | `useDebouncedValue(query, 300)`                                         | `useDebouncedValue(query, { debounceMs: 300 })`                             |
|                                                                                                             | `useThrottledValue(scrollY, 100)`                                       | `useThrottledValue(scrollY, { throttleMs: 100 })`                           |
|                                                                                                             | `useConditionalEffect(effect, deps, isChanged)`                         | `useConditionalEffect(effect, deps, { condition: isChanged })`              |
| 時間のオプション名が `Ms` で終わる                                                                          | `useDebouncedCallback({ timeThreshold: 300 })`                          | `useDebouncedCallback({ debounceMs: 300 })`                                 |
|                                                                                                             | `useThrottledCallback({ timeThreshold: 300 })`                          | `useThrottledCallback({ throttleMs: 300 })`                                 |
|                                                                                                             | `useImpressionRef({ timeThreshold })`, `<ImpressionArea timeThreshold>` | `useImpressionRef({ timeThresholdMs })`, `<ImpressionArea timeThresholdMs>` |
|                                                                                                             | `useAvoidKeyboard({ transitionDuration })`                              | `useAvoidKeyboard({ transitionDurationMs })`                                |
| `useDebouncedCallback` と `useThrottledCallback` が `onChange` の代わりに `callback` を受け取る             | `useDebouncedCallback({ onChange: search })`                            | `useDebouncedCallback({ callback: search })`                                |
| `useDebouncedCallback` と `useThrottledCallback` がラップする関数の型を受け取る                             | `useDebouncedCallback<string>({ onChange: search })`                    | `useDebouncedCallback<(value: string) => void>({ callback: search })`       |
| スロットルフックの `edges` が `leading` と `trailing` に変わる                                              | `useThrottle(fn, 100, { edges: ['leading'] })`                          | `useThrottle(fn, 100, { leading: true, trailing: false })`                  |
| `useDoubleClick` のオプション名が変わる                                                                     | `useDoubleClick({ click, doubleClick, delay })`                         | `useDoubleClick({ onClick, onDoubleClick, delayMs })`                       |

## 3. 手で確認すること

次の変更は、コードはそのままでも動作が変わります。そのため codemod では書き換えられません。

### ブラウザのフックが固定値から始まる

`useScrollDirection`、`useVisualViewport`、`useNetworkStatus`、`usePageVisibility`、`useSafeAreaInset` は、クライアントの最初のレンダリングでサーバーと同じ値を返し、ブラウザの値はマウント後に反映されます。これでハイドレーションのミスマッチはなくなりますが、最初のレンダリングでブラウザの値を読んでいたコードは、下の表の値を受け取るようになります。

| フック               | 最初のレンダリング                                |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState` が JSON の値を検査する

`serializer` と `deserializer` を渡さずに、`Date`、`Map`、関数、`NaN` など JSON で表せない値を設定すると、元とは異なる値を黙って保存する代わりに、その値のパスを含むエラーを投げるようになりました。こうした値は `serializer` と `deserializer` の両方を渡して保存してください。また、`refresh` はストレージを読み直すだけになり、ストレージへの書き込みは行いません。

### `subscribeKeyboardHeight` がすぐにコールバックを呼ぶ

購読した直後にコールバックが 1 回実行されるようになりました。v0 と同じ動作にするには `immediate: false` を渡してください。

### `useDebouncedCallback` と `useThrottledCallback` が同じ値でも実行する

フックが最後にコールバックへ渡した値と同じ値で呼んでも、スキップしなくなりました。`setQuery` のような状態の setter は結果が変わりませんが、ログやリクエストを送る関数のように副作用のある関数は、同じ値でもう一度実行されます。スキップする動作に頼っていた場合は、その関数の中で値を比較してください。

### `usePrevious` が `Object.is` で比較する

`usePrevious` の既定の比較が `===` から `Object.is` に変わりました。`NaN` をもう一度レンダリングしても前の値を上書きしなくなり、`0` と `-0` の間で切り替わった場合も変更として扱います。

### `useGeolocation` がオプションの変更時に手動の watch を開始し直す

`startTracking()` で始めた watch は、`enableHighAccuracy`、`maximumAge`、`timeout` が変わると新しいオプションで開始し直すようになりました。`mountBehavior: 'watch'` はもともとこの動作です。以前は、停止して開始し直すまで、開始時のオプションのままでした。

### `useImpressionRef` と `ImpressionArea` がエフェクトの再実行後に表示開始をもう一度通知する

`<Activity mode="hidden">` の中のように、状態を保ったままエフェクトだけがクリーンアップされて再実行されると、要素が再び見えたときに `onImpressionStart` がもう一度呼ばれるようになりました。以前は、クリーンアップ時に終了を通知したあと、その後の表示開始は通知されませんでした。

## 非推奨の名前

次の名前は v1 でもそのまま動作し、エディタに非推奨の表示が出るだけです。都合のよいときに書き換えてください。

| 非推奨                     | 代わりに使う名前                                                 |
| -------------------------- | ---------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                        |
| `useDebounce`              | `useDebouncedCallback`, `useDebouncedState`, `useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`, `useThrottledState`, `useThrottledValue` |

ただし `useThrottle` の `edges` オプションは手順 2 の表のとおり変わり、この書き換えは codemod が行います。

`usePageVisibilityEffect` はコールバックをオプションオブジェクトの `onChange` で受け取ります。そのため `useVisibilityEvent(callback, { immediate: true })` は `usePageVisibilityEffect({ onChange: callback, immediate: true })` になります。

変更の全体は [v1.0.0 のロードマップ](https://github.com/toss/react-simplikit/issues/533)と[変更履歴](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md)で確認できます。
