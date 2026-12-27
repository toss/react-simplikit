---
description: 将 react-simplikit 从 v0 升级到 v1
---

# 迁移到 v1

v1 让 Hook 的接口更容易预测。这些改动大多是机械性的，所以 codemod 会帮你完成改写。

## 1. 运行 codemod

运行 codemod 需要 Node.js 22 或更高版本。只要 `git status` 显示任何改动（包括未跟踪的文件），codemod 就会停止，所以请先提交你的改动或运行 `git stash -u`。如果项目仍在导入 `@react-simplikit/mobile`，请运行 `npx @react-simplikit/codemods@latest mobile-to-root .`，按它输出的步骤操作，然后提交结果。

现在，在项目根目录下运行 `v0-to-v1`：

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

省略 `--from` 时，codemod 会读取已安装的 `react-simplikit` 版本，并保持该版本执行回调的时机。在以下情况下，请自行传入升级前的版本，例如 `--from 0.0.42`：

- 你运行过 `mobile-to-root`。它可能会把 `react-simplikit` 提升到 `^0.2.0`，所以请传入运行它之前使用的版本。
- codemod 因为找不到已安装的版本，或发现已安装的是 v1 而停止。在 Yarn PnP 项目中，用 `npx` 运行时找不到已安装的版本。

如果它因为找到多个版本而停止，请对每个工作区分别运行。

加上 `--dry --print` 可以只查看改动而不写入文件。codemod 只改写从 `react-simplikit` 导入的调用。

无法安全改写的代码（例如通过变量传入、键名已改的选项）会保持原样，并连同文件和行号输出在以 `REP` 开头的行中。请手动修复这些代码。少数写法（例如通过 `const { useTimeout } = simplikit` 从命名空间导入中取出 Hook）会被直接跳过而不输出提示，[codemod README](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1) 列出了这些写法。请只对 v0 代码运行一次 codemod，因为你已经手动改为 v1 的代码可能会被再次改写。

接着升级。v1 需要 React 18 或 19：

```sh
npm install react-simplikit@1
```

然后运行格式化工具、类型检查器和测试。在 TypeScript 中，类型检查器会标出大部分仍是 v0 写法的调用。

## 2. codemod 会改写的内容

codemod 会把下表中的 v0 代码自动改写为 v1 代码。

| 改动                                                                                 | v0                                                                       | v1                                                                                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `useBooleanState` 返回 `[value, actions]`                                            | `const [open, setTrue, setFalse, toggle] = useBooleanState()`            | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                      |
| `useStorageState` 返回 `[value, actions]`                                            | `const [token, setToken, refresh] = useStorageState('token')`            | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`            |
| `useCounter` 返回 `[value, actions]`                                                 | `const { count, increment } = useCounter(0)`                             | `const [count, { increment }] = useCounter(0)`                                         |
| `useInterval` 接收一个选项对象                                                       | `useInterval(poll, 1000)`                                                | `useInterval({ onTick: poll, delayMs: 1000 })`                                         |
|                                                                                      | `useInterval(poll, { delay: 1000, immediate: true })`                    | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                        |
| `useTimeout` 接收一个选项对象                                                        | `useTimeout(close, 3000)`                                                | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                      |
| `useLongPress`、`useIntersectionObserver` 和 `usePreservedCallback` 接收一个选项对象 | `useLongPress(open, { delay: 500 })`                                     | `useLongPress({ onLongPress: open, delayMs: 500 })`                                    |
|                                                                                      | `useIntersectionObserver(onIntersect)`                                   | `useIntersectionObserver({ onIntersect })`                                             |
|                                                                                      | `usePreservedCallback(submit)`                                           | `usePreservedCallback({ callback: submit })`                                           |
| 值之后或回调及其 deps 之后的参数移入选项对象                                         | `useInputState('', trim)`                                                | `useInputState('', { transformValue: trim })`                                          |
|                                                                                      | `usePrevious(user, isSameUser)`                                          | `usePrevious(user, { equalityFn: isSameUser })`                                        |
|                                                                                      | `usePreservedReference(filters, isSame)`                                 | `usePreservedReference(filters, { equalityFn: isSame })`                               |
|                                                                                      | `useOutsideClickEffect(element, close)`                                  | `useOutsideClickEffect(element, { onOutsideClick: close })`                            |
|                                                                                      | `useDebouncedValue(query, 300)`                                          | `useDebouncedValue(query, { debounceMs: 300 })`                                        |
|                                                                                      | `useThrottledValue(scrollY, 100)`                                        | `useThrottledValue(scrollY, { throttleMs: 100 })`                                      |
|                                                                                      | `useConditionalEffect(effect, deps, isChanged)`                          | `useConditionalEffect(effect, deps, { condition: isChanged })`                         |
| 时间选项以 `Ms` 结尾                                                                 | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`         | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                          |
|                                                                                      | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`           | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`                       |
|                                                                                      | `<ImpressionArea timeThreshold={1000}>`                                  | `<ImpressionArea timeThresholdMs={1000}>`                                              |
|                                                                                      | `useAvoidKeyboard({ transitionDuration: 300 })`                          | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                      |
| `useDebouncedCallback` 和 `useThrottledCallback` 用 `callback` 取代 `onChange`       | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`           | `useThrottledCallback({ callback: save, throttleMs: 500 })`                            |
| `useDebouncedCallback` 和 `useThrottledCallback` 的类型参数改为所包装函数的类型      | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })` | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })` |
| 节流 Hook 的 `edges` 改为 `leading` 和 `trailing`                                    | `useThrottle(fn, 100, { edges: ['leading'] })`                           | `useThrottle(fn, 100, { leading: true, trailing: false })`                             |
| `useDoubleClick` 的选项改名                                                          | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`       | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`               |

0.4.1 之前的版本会比 v1 更频繁地执行下列回调。codemod 会添加代码来保持升级前版本的执行时机。如果不需要保持 v0 的执行时机，请传入 `--from 0.4.1`。

| 回调                                                       | 涉及的 v0 版本 | v0 的执行时机            | v1 的执行时机             |
| ---------------------------------------------------------- | -------------- | ------------------------ | ------------------------- |
| 同时传入 `enabled` 时，`useInterval` 的 `immediate` 执行   | 0.0.51 之前    | 每次 `enabled` 开启时    | 仅在 `enabled` 首次开启时 |
| 选项对象在渲染期间创建时，`useIntersectionObserver` 的回调 | 0.3.0 之前     | 元素可见期间的每次渲染后 | 可见状态或选项的值变化时  |
| `useVisibilityEvent` 的 `immediate` 执行                   | 0.4.1 之前     | 每次回调变化时           | 仅在挂载时执行一次        |

对于 `useIntersectionObserver` 和 `useVisibilityEvent` 的调用，如果再次执行回调不会带来任何变化，codemod 就不会添加代码。无法添加代码的调用会输出在 `REP` 行中。

## 3. 需要手动检查的内容

下面这些改动不改变代码写法，但会改变行为，所以 codemod 无法替你完成。注明了 v0 版本的改动，仅在你从更早的版本升级时适用。

### 浏览器 Hook 从固定值开始

`useScrollDirection`、`useVisualViewport`、`useNetworkStatus`、`usePageVisibility` 和 `useSafeAreaInset` 在客户端首次渲染时返回与服务端相同的值，挂载后才会更新为浏览器的实际值。在首次渲染时读取浏览器值的代码，现在会得到下表中的值。

| Hook                 | 首次渲染                                          |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState` 会检查 JSON 值

不传 `serializer` 和 `deserializer` 时，如果设置的值无法用 JSON 表示，例如 `Date`、`Map`、`NaN` 或包含函数的对象，现在会抛出错误并指出该值所在的路径。`defaultValue` 也会在挂载时以同样的方式检查，即使存储中已经有值。存储这类值时，请同时传入 `serializer` 和 `deserializer`。两者必须一起传入，只传其中一个会产生类型错误，并在运行时被忽略。状态的类型也从 `Serializable<T>` 改为 `T`，所以传入 `defaultValue: null` 时，`useStorageState<string | null>` 的状态类型从 `string` 变为 `string | null`。现在即使存储的字符串没有变化，`refresh` 也会重新反序列化该值。在 0.4.2 之前，它还会把当前值写回存储，因此键尚无值时会存入 `defaultValue`；现在它只读取。

如果类型参数包含 `Date` 这类 JSON 无法表示的类型，或在其他文件中声明的类型，codemod 会将 `JSON.stringify` 和 `JSON.parse` 作为 `serializer` 和 `deserializer` 传入，以保持 v0 的行为。没有类型参数的调用，以及可能存储 `NaN` 的调用，请手动检查。

### `subscribeKeyboardHeight` 会立即调用回调

现在订阅后回调会立刻执行一次。传入 `immediate: false` 可以保持 v0 的行为。codemod 会为每个没有设置 `immediate` 的调用输出一条 `REP` 行。如果你想要新的行为，保持调用不变即可。

### `useDebouncedCallback` 和 `useThrottledCallback` 遇到相同的值也会执行

现在即使传入的值与 Hook 上一次传给回调的值相同，也不会再跳过调用。像 `setQuery` 这样的状态 setter 结果不变，但发送日志或请求等有副作用的函数，会用相同的值再执行一次。如果你依赖跳过的行为，请在该函数内部自行比较值。

### 节流和防抖 Hook 用同一个定时器处理连续调用

在 0.3.0 之前，连续调用时，这些 Hook 执行回调的时机与 v1 不同。

| Hook                                                         | 0.3.0 之前           | v1                                       |
| ------------------------------------------------------------ | -------------------- | ---------------------------------------- |
| 只使用 `trailing` 的 `useThrottle` 和 `useThrottledCallback` | 调用停止后执行一次   | 连续调用期间每隔 `throttleMs` 执行一次   |
| 使用 `leading` 的 `useThrottledCallback`                     | 每次以不同的值调用时 | 每个 `throttleMs` 内最多一次             |
| 使用 `leading` 的 `useDebouncedCallback`                     | 每次以不同的值调用时 | 首次调用时执行一次，调用停止后再执行一次 |

现在，当 `debounceMs`、`throttleMs`、`leading` 或 `trailing` 变化时，`useDebouncedCallback` 和 `useThrottledCallback` 也会取消仍在等待的调用。

### `useOutsideClickEffect` 会忽略触发该元素渲染的那次点击

在 0.4.2 之前，打开弹出层的那次点击可能同时触发回调，使弹出层立即关闭。现在，元素出现后，在延迟为 0 的 `setTimeout` 执行之前，点击都会被忽略。因此在测试中，请先等该定时器执行完，再点击外部。

点击后会移除自身的内部元素（例如删除按钮），现在也不再被视为外部点击。

### `useControlledState` 会在更新后调用 `onChange`

在 0.3.1 之前，不传 `value` 时，每次调用 setter 都会在其中执行 `onChange`。现在它会在状态更新后以最终值执行一次。如果最终值与之前相同，或组件在同一次更新中卸载，则不会执行。不传 `value` 时，同一事件中的函数式更新现在也会累加，因此调用两次 `setCount(count => count + 1)` 会增加 2，而不是 1。

### `useMap` 和 `useSet` 会跳过没有变化的更新

为键设置它已有的值、添加集合中已有的值，或移除不存在的值，都不再触发重新渲染。如果你的代码直接修改已存储的对象后再次设置它，请改为传入新对象。在 0.4.2 之前，`reset` 会恢复到首次传入的初始值，现在则使用最新的初始值。

### `usePrevious` 使用 `Object.is` 比较

`usePrevious` 的默认比较从 `===` 改为 `Object.is`。现在再次渲染 `NaN` 不会覆盖上一个值，而 `0` 与 `-0` 之间的切换会被视为变化。

### `useGeolocation` 会在选项变化时重新开始手动启动的位置跟踪

通过 `startTracking()` 开始的位置跟踪，现在会在 `enableHighAccuracy`、`maximumAge` 或 `timeout` 变化时用新选项重新开始，与 `mountBehavior: 'watch'` 原本的行为一致。

### `useImpressionRef` 和 `ImpressionArea` 会延后通知短暂曝光的结束

在 0.3.0 之前，如果元素在可见后的 `timeThresholdMs` 内离开视口，会立即调用 `onImpressionEnd`。现在会在元素离开视口后再经过 `timeThresholdMs` 才调用。如果元素在此之前再次可见，则既不通知结束，也不通知新的开始，因此曝光日志可能会减少。

### `useImpressionRef` 和 `ImpressionArea` 在 effect 重新运行后会再次通知曝光开始

当状态保留、effect 被清理后重新运行时（例如在 `<Activity mode="hidden">` 内），如果清理时通知了曝光结束，现在元素再次可见时会再调用一次 `onImpressionStart`。

## 已弃用的名称

这些名称在 v1 中仍然可用，只会在编辑器中显示弃用提示。它们的参数也没有变化，只有 `useThrottle` 的 `edges` 选项会改变，这一改动由 codemod 完成。方便时再替换即可。

| 已弃用                     | 改用                                                                 |
| -------------------------- | -------------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                    |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                            |
| `useDebounce`              | `useDebouncedCallback`<br>`useDebouncedState`<br>`useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`<br>`useThrottledState`<br>`useThrottledValue` |

`usePageVisibilityEffect`、`useDebouncedCallback` 和 `useThrottledCallback` 通过选项对象接收回调。例如，`useVisibilityEvent(callback, { immediate: true })` 变为 `usePageVisibilityEffect({ onChange: callback, immediate: true })`，`useDebounce(search, 300)` 变为 `useDebouncedCallback({ callback: search, debounceMs: 300 })`。

完整的改动列表见 [v1.0.0 路线图](https://github.com/toss/react-simplikit/issues/533)和[更新日志](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md)。
