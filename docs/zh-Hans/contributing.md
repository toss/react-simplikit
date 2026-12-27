# 为 react-simplikit 做贡献

任何人都可以为 `react-simplikit` 做贡献。本指南说明这个库接受哪些实现、代码遵循哪些规则，以及改动如何发布。

## 贡献范围 {#scope}

`react-simplikit` 接受以下两类实现。

- 可以在浏览器、服务端渲染、React Native 等所有 React 环境中运行的 Hook、组件和工具函数
- 解决浏览器和移动端 Web 特有问题的 Hook 和工具函数，例如屏幕键盘、安全区域内边距和视觉视口

干预 React 生命周期或依赖其他库的实现不在接受范围内。原因请参阅[设计原则](./intro.md#design-principles)。

## 贡献步骤 {#steps}

1. 使用[脚手架命令](#scaffolding)创建文件。
2. 按照[实现规则](#implementation-rules)编写实现，并从 `packages/react-simplikit/src/index.ts` 导出。
3. 编写[测试](#tests)，使覆盖率保持在 100%。
4. 编写 [JSDoc](#jsdoc)，并由它生成英文文档。
5. 如果改动影响已发布的包，请添加 [changeset](#changeset)。
6. 创建 PR。

修改指南或翻译时，直接编辑该页面并创建 PR 即可。英文 API 页面是自动生成的，因此请改为修改 [JSDoc](#jsdoc)。

## 脚手架 {#scaffolding}

脚手架命令会创建实现所需的基本文件。

```bash
yarn run scaffold <name> --type <type>
```

- `name`：实现的名称。
- `type`：`component`、`hook` 或 `util`。可以简写为 `--t c`、`--t h` 或 `--t u`。

例如，运行 `yarn run scaffold useButton --type hook` 会在 `packages/react-simplikit/src/hooks/useButton` 中创建 `useButton.ts`、`useButton.spec.ts` 和 `index.ts`。

## 实现规则 {#implementation-rules}

这些规则将[设计原则](./intro.md#design-principles)应用到代码中。

### 参数 {#arguments}

与 React 自带的 Hook 一样，值以及带有依赖数组的回调使用位置参数。其余内容都放在选项对象中，这样新增选项时不会产生破坏性变更。

| Hook 接收的内容 | 形式                           | 示例                                                  |
| --------------- | ------------------------------ | ----------------------------------------------------- |
| 一个值          | 先是值，然后是选项对象         | `useDebouncedValue(query, { debounceMs: 300 })`       |
| 只有回调        | 一个选项对象                   | `useInterval({ onTick, delayMs: 1000 })`              |
| 回调和依赖数组  | 依次为回调、依赖数组、选项对象 | `useConditionalEffect(effect, [page], { condition })` |

### 返回值 {#return-values}

| Hook 返回的内容                      | 形式               | 示例                |
| ------------------------------------ | ------------------ | ------------------- |
| 单个值                               | 值本身             | `useDebouncedValue` |
| 状态和一个操作                       | `[state, action]`  | `useToggle`         |
| 状态和两个或更多操作                 | `[state, actions]` | `useBooleanState`   |
| 其他结果，或者将来可能增加字段的结果 | 对象               | `useKeyboardHeight` |

如果有两个或更多操作，请将它们放在一个对象中，例如 `const [open, { setTrue, setFalse }] = useBooleanState(false)`。

### React 与 TypeScript {#react-and-typescript}

- 只使用具名导出。
- 尽可能让 TypeScript 推断类型，不要使用 `any`。对于调用方传入的函数，其参数类型使用 `src/_internal/types.ts` 中的 `CallerTypedArgs`。
- 向 `useEffect` 传入具名函数。如果 effect 订阅了事件或启动了定时器，请返回清理函数。

### 服务端渲染 {#server-rendering}

服务端没有 `window`，而客户端首次渲染的结果如果与服务端的 HTML 不同，就会导致 hydration 不匹配。请使用以下两种方式之一，在 hydration 完成之前返回固定的值。

- 如果可以同步读取当前值并订阅它的变化，请使用 `useSyncExternalStore`，并在服务端快照中返回固定的值。`useMediaQuery` 采用这种方式。
- 其他情况下，从固定的值开始，并在 effect 中更新。`useVisualViewport` 采用这种方式。

```ts
const [state, setState] = useState(FIXED_INITIAL_VALUE);

useEffect(function syncBrowserState() {
  setState(readBrowserApi());
}, []);
```

### 浏览器和移动端 Web {#browsers-and-mobile-web}

- 对 `scroll`、`resize` 等频繁触发的事件进行节流，值没有变化时跳过更新。
- 对不紧急的更新使用 `startTransition`。
- 如果处理函数不会调用 `preventDefault`，请注册为被动事件监听器。
- 处理平台之间的差异，而不是只支持其中一个平台。例如，屏幕键盘打开时，iOS Safari 的视觉视口除了缩小还可能发生偏移，而 Android Chrome 默认只会缩小视觉视口。
- jsdom 无法重现视觉视口和屏幕键盘，因此还需要在真实的 iOS Safari 和 Android Chrome 设备上测试。

## 测试 {#tests}

每个实现都需要测试，并且覆盖率必须保持在 100%。请覆盖每个分支、每个提前返回，以及每个 effect 的清理函数。

```bash
yarn test:coverage
```

Hook 和组件还需要编写服务端渲染测试。`renderHookSSR.serverOnly` 和 `renderSSR.serverOnly` 在没有 `window` 和 `document` 的环境中渲染，因此在渲染期间读取浏览器 API 会导致测试失败。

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

对于组件，`await renderSSR(() => <Component />)` 会先渲染为 HTML，再进行 hydration，hydration 失败时测试也会失败。这两步都在有 `window` 的环境中运行，因此无法发现由检查 `window` 引起的不匹配。

## JSDoc {#jsdoc}

英文 API 文档由 [JSDoc](https://jsdoc.app/) 生成，因此不需要单独编写。请用英文编写 JSDoc，运行以下命令，并将生成的结果随 PR 一起提交。

```bash
yarn docs:gen <name>
```

翻译是单独维护的。没有翻译的页面会附带提示并以英文显示。

::: warning
如果 JSDoc 不符合以下规则，CI 可能会失败。
:::

| 标签           | 使用场景           | 格式                                                                             |
| -------------- | ------------------ | -------------------------------------------------------------------------------- |
| `@description` | 始终               | 说明实现的作用                                                                   |
| `@example`     | 始终               | 展示用法的代码                                                                   |
| `@param`       | 有参数时           | `@param {<类型>} <名称> - <说明>`<br>可选参数的名称用方括号括起来，即 `[<名称>]` |
| `@returns`     | 有返回值时         | `@returns {<类型>} <说明>`                                                       |
| `@deprecated`  | API 已弃用时       | 替代的 API 和迁移方式                                                            |
| `@no-docs`     | API 没有文档页面时 | 只写标签                                                                         |

### 对象参数 {#object-parameters}

为对象本身和它的每个属性都编写 `@param` 标签。如果要在说明下面添加列表，请用 `--` 而不是 `-` 作为每一项的开头。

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

### 对象和元组返回值 {#object-and-tuple-return-values}

每个成员单独用一行说明。如果要说明成员的字段，请用 `:` 作为每一行的开头。

```ts
/**
 * @returns {[Object, () => void]} A tuple containing:
 * - obj `Object` - An object containing:
 *   : label `string` - The label of the input.
 *   : value `string` - The value of the input.
 * - onChange `() => void` - A function to update the value.
 */
```

### 已弃用的 API {#deprecated-apis}

请链接到替代 API 的页面。已弃用的 API 会保留自己的页面，`@deprecated` 的内容会以警告的形式显示在该页面上。

```ts
/**
 * @deprecated Use [`useNew`](https://react-simplikit.slash.page/hooks/useNew) instead.
 */
```

如果 API 不需要单独的页面，例如重命名后保留的旧名称，请同时添加 `@no-docs`。

```ts
/**
 * @no-docs
 * @deprecated Use `useNew` instead.
 */
```

## Changeset {#changeset}

Changeset 是记录改动对应的版本升级类型和 changelog 内容的文件。如果改动影响已发布的包，请创建 changeset，并将生成的文件随 PR 一起提交。

```bash
yarn changeset
```

选择改动的类型，然后写一段简短的说明。

- `patch`：修复 bug 和小改动
- `minor`：保持向后兼容的新功能
- `major`：破坏性变更

如果不确定该选择哪种类型，请咨询维护者。

## 发布 {#release}

发布是自动进行的。

1. 包含 changeset 的 PR 合并到 `main` 后，会创建一个更新版本的 PR。
2. 该 PR 合并后，新版本会发布到 npm。

可以在 [GitHub Actions](https://github.com/toss/react-simplikit/actions) 中查看结果。
