---
description: 帮助你用 React 的方式编写 React 代码的 Hook、组件和工具函数
---

# react-simplikit 简介

`react-simplikit` 是一个提供 Hook、组件和工具函数的库，它只围绕一个理念：**用 React 的方式编写 React 代码**。

它遵循 React 已有的模式，而不是引入新的模式。注册和清理定时器、事件监听器这类重复代码由库来处理，组件中只留下普通的 React 代码。

## 对比代码

下面的示例用于搜索图书列表。输入内容会立即更新，列表则在停止输入 300 毫秒后更新。第一个标签页只使用 React，第二个标签页使用 `react-simplikit`。

要查看运行效果，请渲染 `<BookSearch />` 并输入 `React`。如果使用支持 Server Components 的框架，请将示例放在 Client Component（`'use client'`）中。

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

[`useDebouncedValue`](/zh-Hans/hooks/useDebouncedValue) 把 `searchQuery` 声明为延迟更新的 `query`，输入状态仍由 `useState` 管理。这个 Hook 负责管理定时器，并在组件卸载时取消等待中的更新。

## 设计原则 {#design-principles}

`react-simplikit` 的每个 API 都遵循以下四条原则。

### 贴近 React

API 采用 React 开发者已经熟悉的形式。管理状态的 Hook 像 `useState` 一样返回元组，接收回调和依赖数组的 Hook 则采用与 `useEffect` 相同的参数顺序。

这个库也不会干预 React 的生命周期，而是直接利用 React 自身的行为，不提供 `useMount` 或 `useLifecycles` 这类 Hook。

### 保持实现小而明确

每个 API 只做一件事，不包含隐藏逻辑。需要改变或扩展行为时，将所需的行为作为选项传入。例如，`useIntersectionObserver` 只检测元素是否相交，回调和阈值由你提供。

### 在各种环境中可靠运行

- **测试**：每个函数和每个分支都经过测试，测试覆盖率保持在 100%。
- **服务端渲染**：API 可以在服务端安全渲染，并在设计上避免 hydration 不匹配。
- **浏览器和设备**：iOS Safari 和 Android Chrome 提供视觉视口和屏幕键盘信息的方式不同，有些环境还可能缺少 `window.visualViewport` 这样的 API。读取浏览器状态的 Hook 会处理这些差异，在缺少 API 时安全降级，并在真机上经过验证。
- **类型**：参数、选项和返回值都有完整的类型。实现代码不使用 `any`，唯一的例外是你传入的函数的参数类型，例如 `usePreservedCallback` 接收的回调。

### 只依赖 React

除了对 React 的 peer dependency 之外，`react-simplikit` 没有任何依赖。它还支持 tree shaking，只有你导入的内容才会进入打包产物。

## 下一步

- [安装](/zh-Hans/installation)：将 `react-simplikit` 添加到你的项目中。
- [常见使用场景](/zh-Hans/use-cases)：根据要解决的问题查找 API。
- [API 参考](/zh-Hans/reference)：浏览所有 Hook、组件和工具函数。
- [贡献指南](/zh-Hans/contributing)：了解如何将设计原则应用到代码中。

源代码可以在 [GitHub](https://github.com/toss/react-simplikit) 上查看。
