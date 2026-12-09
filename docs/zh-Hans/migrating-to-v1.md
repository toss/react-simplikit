---
description: 将 react-simplikit 从 v0 升级到 v1
---

# 迁移到 v1

v1 让 Hook 的接口更容易预测：时间选项的名称带上单位，除了值或回调及其 deps 之外的参数都放进选项对象，状态 Hook 返回 `[value, actions]`。这些改动大多是机械性的，所以 codemod 会帮你完成改写。

## 1. 运行 codemod

运行 codemod 需要 Node.js 22 或更高版本。只要 `git status` 显示任何改动（包括未跟踪的文件），codemod 就会停止，所以请先提交你的改动或运行 `git stash -u`。如果项目仍在导入 `@react-simplikit/mobile`，请运行 `npx @react-simplikit/codemods@latest mobile-to-root .`，按它输出的步骤操作，然后提交结果。

现在，在项目根目录下运行 `v0-to-v1`：

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

加上 `--dry --print` 可以只查看改动而不写入文件。codemod 只改写从 `react-simplikit` 导入的调用。

无法安全改写的代码（例如通过变量传入、键名已改的选项）会保持原样，并连同文件和行号输出在以 `REP` 开头的行中。请手动修复这些代码。少数写法（例如通过 `const { useTimeout } = simplikit` 从命名空间导入中取出 Hook）会被直接跳过而不输出提示，[codemod README](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1) 列出了这些写法。请只对 v0 代码运行一次 codemod：对它自己的输出再次运行不会产生改动，但你已经手动改为 v1 的代码（例如上面这些手动修复）可能会被再次改写。

接着升级。v1 需要 React 18 或 19：

```sh
npm install react-simplikit@1
```

然后运行格式化工具、类型检查器和测试。在 TypeScript 中，类型检查器会标出大部分仍是 v0 写法的调用。

## 2. codemod 会改写的内容

| 改动                                                                                 | v0                                                                                                      | v1                                                                                                          |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `useBooleanState` 返回 `[value, actions]`                                            | `const [open, setTrue, setFalse, toggle] = useBooleanState()`                                           | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                                           |
| `useStorageState` 返回 `[value, actions]`                                            | `const [token, setToken, refresh] = useStorageState('token')`                                           | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`                                 |
| `useCounter` 返回 `[value, actions]`                                                 | `const { count, increment } = useCounter(0)`                                                            | `const [count, { increment }] = useCounter(0)`                                                              |
| `useInterval` 接收一个选项对象                                                       | `useInterval(poll, 1000)`                                                                               | `useInterval({ onTick: poll, delayMs: 1000 })`                                                              |
|                                                                                      | `useInterval(poll, { delay: 1000, immediate: true })`                                                   | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                                             |
| `useTimeout` 接收一个选项对象                                                        | `useTimeout(close, 3000)`                                                                               | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                                           |
| `useLongPress`、`useIntersectionObserver` 和 `usePreservedCallback` 接收一个选项对象 | `useLongPress(open, { delay: 500 })`                                                                    | `useLongPress({ onLongPress: open, delayMs: 500 })`                                                         |
|                                                                                      | `useIntersectionObserver(onIntersect, { threshold: 0.5 })`                                              | `useIntersectionObserver({ onIntersect, threshold: 0.5 })`                                                  |
|                                                                                      | `usePreservedCallback(submit)`                                                                          | `usePreservedCallback({ callback: submit })`                                                                |
| 值之后或回调及其 deps 之后的参数移入选项对象                                         | `useInputState('', trim)`                                                                               | `useInputState('', { transformValue: trim })`                                                               |
|                                                                                      | `usePrevious(user, isSameUser)`                                                                         | `usePrevious(user, { equalityFn: isSameUser })`                                                             |
|                                                                                      | `usePreservedReference(filters, isSame)`                                                                | `usePreservedReference(filters, { equalityFn: isSame })`                                                    |
|                                                                                      | `useOutsideClickEffect(element, close)`                                                                 | `useOutsideClickEffect(element, { onOutsideClick: close })`                                                 |
|                                                                                      | `useDebouncedValue(query, 300)`                                                                         | `useDebouncedValue(query, { debounceMs: 300 })`                                                             |
|                                                                                      | `useThrottledValue(scrollY, 100)`                                                                       | `useThrottledValue(scrollY, { throttleMs: 100 })`                                                           |
|                                                                                      | `useConditionalEffect(effect, deps, isChanged)`                                                         | `useConditionalEffect(effect, deps, { condition: isChanged })`                                              |
| 时间选项以 `Ms` 结尾                                                                 | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`                                        | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                                               |
|                                                                                      | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`, `<ImpressionArea timeThreshold={1000}>` | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`, `<ImpressionArea timeThresholdMs={1000}>` |
|                                                                                      | `useAvoidKeyboard({ transitionDuration: 300 })`                                                         | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                                           |
| `useDebouncedCallback` 和 `useThrottledCallback` 用 `callback` 取代 `onChange`       | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`                                          | `useThrottledCallback({ callback: save, throttleMs: 500 })`                                                 |
| `useDebouncedCallback` 和 `useThrottledCallback` 的类型参数改为所包装函数的类型      | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })`                                | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })`                      |
| 节流 Hook 的 `edges` 改为 `leading` 和 `trailing`                                    | `useThrottle(fn, 100, { edges: ['leading'] })`                                                          | `useThrottle(fn, 100, { leading: true, trailing: false })`                                                  |
| `useDoubleClick` 的选项改名                                                          | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`                                      | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`                                    |

## 3. 需要手动检查的内容

下面这些改动不改变代码写法，但会改变行为，所以 codemod 无法替你完成。

### 浏览器 Hook 从固定值开始

`useScrollDirection`、`useVisualViewport`、`useNetworkStatus`、`usePageVisibility` 和 `useSafeAreaInset` 在客户端首次渲染时返回与服务端相同的值，浏览器的值在挂载后才会更新。这修复了 hydration 不匹配的问题，但在首次渲染时读取浏览器值的代码，现在会得到下表中的值。

| Hook                 | 首次渲染                                          |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState` 会检查 JSON 值

不传 `serializer` 和 `deserializer` 时，如果设置的值无法用 JSON 表示，例如 `Date`、`Map`、`NaN` 或包含函数的对象，现在会抛出错误并指出该值所在的路径，而不是存入被 JSON 改动过的值。`defaultValue` 也会在挂载时以同样的方式检查，即使存储中已经有值。存储这类值时，请同时传入 `serializer` 和 `deserializer`。两者必须一起传入，只传其中一个会产生类型错误，并在运行时被忽略。状态的类型也从 `Serializable<T>` 改为 `T`，所以传入 `defaultValue: null` 时，`useStorageState<string | null>` 的状态类型从 `string` 变为 `string | null`。`refresh` 从 0.4.2 起就不再写入存储，现在即使存储的字符串没有变化，它也会重新反序列化该值。

### `subscribeKeyboardHeight` 会立即调用回调

现在订阅后回调会立刻执行一次。传入 `immediate: false` 可以保持 v0 的行为。codemod 会为每个没有设置 `immediate` 的调用输出一条 `REP` 行。如果你想要新的行为，保持调用不变即可。

### `useDebouncedCallback` 和 `useThrottledCallback` 遇到相同的值也会执行

现在即使传入的值与 Hook 上一次传给回调的值相同，也不会再跳过调用。像 `setQuery` 这样的状态 setter 结果不变，但发送日志或请求等有副作用的函数，会用相同的值再执行一次。如果你依赖跳过的行为，请在该函数内部自行比较值。

### `usePrevious` 使用 `Object.is` 比较

`usePrevious` 的默认比较从 `===` 改为 `Object.is`。现在再次渲染 `NaN` 不会覆盖上一个值，而 `0` 与 `-0` 之间的切换会被视为变化。

### `useGeolocation` 会在选项变化时重新开始手动 watch

通过 `startTracking()` 开始的 watch，现在会在 `enableHighAccuracy`、`maximumAge` 或 `timeout` 变化时用新选项重新开始，与 `mountBehavior: 'watch'` 原本的行为一致。以前它会一直使用开始时的选项，直到停止后再重新开始。

### `useImpressionRef` 和 `ImpressionArea` 在 effect 重新运行后会再次通知曝光开始

当状态保留、effect 被清理后重新运行时（例如在 `<Activity mode="hidden">` 内），如果清理时通知了曝光结束，现在元素再次可见时会再调用一次 `onImpressionStart`。以前，这次曝光开始会被漏掉。

## 已弃用的名称

这些名称在 v1 中仍然可用，只会在编辑器中显示弃用提示。它们的参数也没有变化，只有 `useThrottle` 的 `edges` 选项会按第 2 步的表格所示改变，这一改动由 codemod 完成。方便时再替换即可。

| 已弃用                     | 改用                                                             |
| -------------------------- | ---------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                        |
| `useDebounce`              | `useDebouncedCallback`, `useDebouncedState`, `useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`, `useThrottledState`, `useThrottledValue` |

`usePageVisibilityEffect` 通过选项对象中的 `onChange` 接收回调，所以 `useVisibilityEvent(callback, { immediate: true })` 变为 `usePageVisibilityEffect({ onChange: callback, immediate: true })`。`useDebouncedCallback` 和 `useThrottledCallback` 同样接收一个选项对象，所以 `useDebounce(search, 300)` 变为 `useDebouncedCallback({ callback: search, debounceMs: 300 })`，`useThrottle(track, 100)` 变为 `useThrottledCallback({ callback: track, throttleMs: 100 })`。

完整的改动列表见 [v1.0.0 路线图](https://github.com/toss/react-simplikit/issues/533)和[更新日志](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md)。
