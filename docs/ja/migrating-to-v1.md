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

`--from` を省略すると、codemod はインストール済みの `react-simplikit` のバージョンを読み取り、そのバージョンでのコールバックの実行タイミングを保ちます。次の場合は、`--from 0.0.42` のように、アップグレード前のバージョンを自分で渡してください。

- `mobile-to-root` を実行した場合。`react-simplikit` が `^0.2.0` に上がることがあるので、実行前に使っていたバージョンを渡してください。
- インストール済みのバージョンが見つからないか、v1 がインストールされていて codemod が停止した場合。Yarn PnP のプロジェクトでは、`npx` で実行するとインストール済みのバージョンが見つかりません。

複数のバージョンが見つかって停止した場合は、ワークスペースごとに実行してください。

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

0.4.1 より前のバージョンは、以下のコールバックを v1 より頻繁に実行します。codemod は、アップグレード前のバージョンの実行タイミングを保つコードを追加します。v0 の実行タイミングを保つ必要がない場合は、`--from 0.4.1` を渡してください。

| コールバック                                                                     | 対象の v0     | v0 の実行タイミング                        | v1 の実行タイミング                        |
| -------------------------------------------------------------------------------- | ------------- | ------------------------------------------ | ------------------------------------------ |
| `enabled` も渡した `useInterval` の `immediate` による実行                       | 0.0.51 より前 | 有効になるたび                             | 初めて有効になったときのみ                 |
| レンダリング中に作成したオプションオブジェクトを渡した `useIntersectionObserver` | 0.3.0 より前  | 要素が表示されている間、レンダリングのたび | 表示状態またはオプションの値が変わったとき |
| `useVisibilityEvent` の `immediate` による実行                                   | 0.4.1 より前  | コールバックが変わるたび                   | マウント時に 1 回                          |

`useIntersectionObserver` と `useVisibilityEvent` の呼び出しには、コールバックを再実行しても結果が変わらない場合、コードを追加しません。コードを追加できない呼び出しは `REP` の行に表示します。

## 3. 手で確認すること

次の変更は、コードはそのままでも動作が変わります。そのため codemod では書き換えられません。v0 のバージョンを記載した変更は、それより前のバージョンからアップグレードする場合にのみ当てはまります。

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

`serializer` と `deserializer` を渡さずに、`Date`、`Map`、`NaN`、関数を含むオブジェクトなど JSON で表せない値を設定すると、その値のパスを含むエラーを投げるようになりました。`defaultValue` もマウント時に同じように検査され、ストレージにすでに値がある場合も対象です。こうした値は `serializer` と `deserializer` の両方を渡して保存してください。この 2 つは必ず一緒に渡す必要があり、片方だけを渡すと型エラーになり、実行時には無視されます。状態の型も `Serializable<T>` から `T` に変わり、`defaultValue: null` を渡した `useStorageState<string | null>` の状態の型は `string` ではなく `string | null` になります。v1 の `refresh` は、保存された文字列が変わっていなくても値をデシリアライズし直します。0.4.2 より前の `refresh` は現在の値をストレージに書き戻していたため、値のないキーに `defaultValue` が保存されていましたが、現在は読み取るだけです。

型引数に `Date` のような JSON で表現できない型や、別のファイルで宣言された型が含まれていると、codemod は `serializer` と `deserializer` に `JSON.stringify` と `JSON.parse` を渡して v0 の動作を保ちます。型引数のない呼び出しと、`NaN` を保存しうる呼び出しは手で確認してください。

### `subscribeKeyboardHeight` がすぐにコールバックを呼ぶ

購読した直後にコールバックが 1 回実行されるようになりました。v0 と同じ動作にするには `immediate: false` を渡してください。codemod は、`immediate` を指定していない呼び出しごとに `REP` の行を表示します。新しい動作でよければ、呼び出しはそのままにしてください。

### `useDebouncedCallback` と `useThrottledCallback` が同じ値でも実行する

フックが最後にコールバックへ渡した値と同じ値で呼んでも、スキップしなくなりました。`setQuery` のような状態の setter は結果が変わりませんが、ログやリクエストを送る関数のように副作用のある関数は、同じ値でもう一度実行されます。スキップする動作に頼っていた場合は、その関数の中で値を比較してください。

### スロットルとデバウンスのフックが連続した呼び出しを 1 つのタイマーで処理する

0.3.0 より前では、呼び出しが続くときにコールバックを実行するタイミングが v1 と異なりました。

| フック                                                        | 0.3.0 より前                | v1                                                 |
| ------------------------------------------------------------- | --------------------------- | -------------------------------------------------- |
| `trailing` のみを使う `useThrottle` と `useThrottledCallback` | 呼び出しが止まった後に 1 回 | 呼び出しが続く間、`throttleMs` ごとに 1 回         |
| `leading` を使う `useThrottledCallback`                       | 異なる値で呼び出すたび      | `throttleMs` ごとに最大 1 回                       |
| `leading` を使う `useDebouncedCallback`                       | 異なる値で呼び出すたび      | 最初の呼び出しで 1 回、呼び出しが止まった後に 1 回 |

`useDebouncedCallback` と `useThrottledCallback` は、`debounceMs`、`throttleMs`、`leading`、`trailing` が変わると、待機中の呼び出しもキャンセルするようになりました。

### `useOutsideClickEffect` が要素をレンダリングしたクリックを無視する

0.4.2 より前では、ポップアップを開いたクリックでコールバックも実行され、ポップアップがすぐに閉じることがありました。現在は、要素が表示されてから遅延 0 の `setTimeout` が実行されるまでクリックを無視します。テストでは、このタイマーを待ってから外側をクリックしてください。

内側にある削除ボタンのように、クリックすると自身が取り除かれる要素のクリックも、外側のクリックとして扱わなくなりました。

### `useControlledState` が更新後に `onChange` を呼ぶ

0.3.1 より前では、`value` を渡さない場合、setter を呼ぶたびにその中で `onChange` を実行していました。現在は、状態が更新された後に最終的な値で 1 回だけ実行します。最終的な値が前と同じ場合や、同じ更新でコンポーネントがアンマウントされる場合は実行しません。`value` を渡さない場合は、同じイベント内の関数による更新も累積されるようになり、`setCount(count => count + 1)` を 2 回呼ぶと、1 ではなく 2 増えます。

### `useMap` と `useSet` が変化のない更新をスキップする

キーにすでに設定されている値の再設定、セットにすでにある値の追加、存在しないキーや値の削除では、再レンダリングしなくなりました。保存したオブジェクトを直接変更してから設定し直している場合は、新しいオブジェクトを渡してください。`reset` は、0.4.2 より前では最初に受け取った初期値に戻していましたが、現在は最新の初期値を使います。

### `usePrevious` が `Object.is` で比較する

`usePrevious` のデフォルトの比較方法が `===` から `Object.is` に変わりました。`NaN` をもう一度レンダリングしても前の値を上書きしなくなり、`0` と `-0` の間で切り替わった場合も変更として扱います。

### `useGeolocation` がオプションの変更時に手動の watch を開始し直す

`startTracking()` で始めた watch は、`enableHighAccuracy`、`maximumAge`、`timeout` が変わると新しいオプションで開始し直すようになりました。`mountBehavior: 'watch'` はもともとこの動作です。

### `useImpressionRef` と `ImpressionArea` が短い表示の終了を遅らせて通知する

0.3.0 より前では、要素が見えてから `timeThresholdMs` 以内に見えなくなると、すぐに `onImpressionEnd` を呼んでいました。現在は、見えなくなってから `timeThresholdMs` が経過した後に呼びます。その前に要素が再び見えた場合は、終了も新しい開始も通知しないため、表示ログの件数が減ることがあります。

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
