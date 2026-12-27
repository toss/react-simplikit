![react-simplikit](./public/images/og.png)

# react-simplikit &middot; [![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE) [![codecov](https://codecov.io/gh/toss/react-simplikit/graph/badge.svg?token=RHVOZ3J3TU)](https://codecov.io/gh/toss/react-simplikit) [![Discord Badge](https://discord.com/api/guilds/1281071127052943361/widget.png?style=shield)](https://discord.gg/vGXbVjP2nY)

[English](./README.md) | [한국어](./README-ko_kr.md) | [日本語](./README-ja_jp.md) | 简体中文 | [Español](./README-es.md)

帮助你用 React 的方式编写 React 代码的 Hook、组件和工具函数库。

## 包

| 包                                               | 说明                                                                                       | 版本                                                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| [react-simplikit](./packages/react-simplikit)    | React Hook、组件和工具函数：状态与逻辑、浏览器事件，以及移动端 Web（键盘、安全区域、视口） | [![npm](https://img.shields.io/npm/v/react-simplikit.svg)](https://www.npmjs.com/package/react-simplikit)                     |
| [@react-simplikit/codemods](./packages/codemods) | 为升级 `react-simplikit` 而改写代码库的 codemod                                            | [![npm](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods) |

## 特性

- **贴近 React** - 遵循 React 自身的模式，不干预它的生命周期
- **小而明确** - 每个 API 只做一件事，没有隐藏逻辑
- **在各种环境中可靠运行** - 100% 测试覆盖率、SSR 安全、类型完整
- **除 React 之外没有依赖** - 唯一的 peer dependency 是 React，库本身支持 tree shaking

各项特性的说明请参阅[设计原则](https://react-simplikit.slash.page/zh-Hans/intro.html#design-principles)。

## 安装

```bash
npm install react-simplikit
```

## 快速开始

使用 `useDebouncedCallback`，在用户停止输入 300 ms 后调用搜索函数。此示例中的 `searchAPI` 是由你的应用提供的搜索函数。

```tsx
import { useState } from 'react';
import { useDebouncedCallback } from 'react-simplikit';

function SearchInput() {
  const [query, setQuery] = useState('');

  const debouncedSearch = useDebouncedCallback({
    callback: (value: string) => {
      // 实际的 API 调用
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
      placeholder="输入搜索关键词"
    />
  );
}
```

组件卸载时会自动取消待执行的调用。

### 让固定元素始终位于屏幕键盘上方

应用 `useAvoidKeyboard` 返回的样式，即可在屏幕键盘弹出时将固定的输入框移到键盘上方。

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();

  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, ...style }}>
      <input type="text" placeholder="输入消息..." />
    </div>
  );
}
```

## AI 集成

使用随附的 agent skill，帮助 AI 编程助手查找现有的 Hook、组件和工具函数，并确认 import 和 SSR 规则。

```bash
npx skills add toss/react-simplikit --skill react-simplikit
```

设置方法请参阅 [AI 集成指南](https://react-simplikit.slash.page/zh-Hans/ai-integration.html)。Agent 也可以通过 [llms.txt](https://react-simplikit.slash.page/llms.txt) 查找 API 文档。

## 文档

[常见使用场景](https://react-simplikit.slash.page/zh-Hans/use-cases.html)按要解决的问题列出了相应的 API。

完整文档请访问 [react-simplikit.slash.page](https://react-simplikit.slash.page/zh-Hans)。

## 仓库结构

```
packages/
├── react-simplikit/    # 库本身
├── codemods/           # @react-simplikit/codemods
└── plugin/             # 面向 AI 编程助手的 agent skill
```

## 贡献

欢迎任何人参与贡献。开始之前，请阅读[贡献指南](https://react-simplikit.slash.page/zh-Hans/contributing.html)。

## 许可证

MIT © Viva Republica, Inc. 详情请参见 [LICENSE](./LICENSE)。

<a title="Toss" href="https://toss.im">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://static.toss.im/logos/png/4x/logo-toss-reverse.png">
    <img alt="Toss" src="https://static.toss.im/logos/png/4x/logo-toss.png" width="100">
  </picture>
</a>
