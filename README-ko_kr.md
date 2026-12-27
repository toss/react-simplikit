![react-simplikit](./public/images/og.png)

# react-simplikit &middot; [![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE) [![codecov](https://codecov.io/gh/toss/react-simplikit/graph/badge.svg?token=RHVOZ3J3TU)](https://codecov.io/gh/toss/react-simplikit) [![Discord Badge](https://discord.com/api/guilds/1281071127052943361/widget.png?style=shield)](https://discord.gg/vGXbVjP2nY)

[English](./README.md) | 한국어 | [日本語](./README-ja_jp.md) | [简体中文](./README-zh_hans.md) | [Español](./README-es.md)

리액트를 리액트답게 작성하도록 돕는 훅, 컴포넌트, 유틸리티 라이브러리예요.

## 패키지

| 패키지                                           | 설명                                                                                             | 버전                                                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| [react-simplikit](./packages/react-simplikit)    | React 훅, 컴포넌트, 유틸리티: 상태와 로직, 브라우저 이벤트, 모바일 웹(키보드, Safe Area, 뷰포트) | [![npm](https://img.shields.io/npm/v/react-simplikit.svg)](https://www.npmjs.com/package/react-simplikit)                     |
| [@react-simplikit/codemods](./packages/codemods) | `react-simplikit` 업그레이드에 맞춰 코드베이스를 변환하는 codemod                                | [![npm](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods) |

## 특징

- **React와 같은 사용법** - React의 방식을 따르고 생명주기에 간섭하지 않아요
- **작고 명확한 구현** - API 하나는 한 가지 역할만 하고 숨겨진 로직이 없어요
- **모든 환경에서 안정적인 동작** - 테스트 커버리지 100%를 유지하고 서버에서 안전하게 렌더링하며 모든 API에 타입을 제공해요
- **React에만 의존** - React만 peer dependency로 사용하고 트리 셰이킹을 지원해요

자세한 내용은 [설계 원칙](https://react-simplikit.slash.page/ko/intro.html#design-principles)에서 확인할 수 있어요.

## 설치

```bash
npm install react-simplikit
```

## 빠른 시작

`useDebouncedCallback`을 사용하면 사용자가 입력을 멈추고 300ms가 지난 뒤에 검색 함수를 호출할 수 있어요. 아래 예제의 `searchAPI`는 애플리케이션에서 제공하는 검색 함수예요.

```tsx
import { useState } from 'react';
import { useDebouncedCallback } from 'react-simplikit';

function SearchInput() {
  const [query, setQuery] = useState('');

  const debouncedSearch = useDebouncedCallback({
    callback: (value: string) => {
      // 실제 API 호출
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
      placeholder="검색어를 입력하세요"
    />
  );
}
```

컴포넌트가 언마운트되면 대기 중인 호출을 자동으로 취소해요.

### 고정 요소를 온스크린 키보드 위에 유지하기

`useAvoidKeyboard`가 반환하는 스타일을 적용하면 온스크린 키보드가 열릴 때 고정된 입력창을 키보드 위로 이동할 수 있어요.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();

  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, ...style }}>
      <input type="text" placeholder="메시지를 입력하세요..." />
    </div>
  );
}
```

## AI 연동

에이전트 스킬을 설치하면 AI 코딩 에이전트가 기존 훅, 컴포넌트, 유틸리티를 찾고 import와 서버 렌더링 규칙을 확인할 수 있어요.

```bash
npx skills add toss/react-simplikit --skill react-simplikit
```

설정 방법은 [AI 연동 가이드](https://react-simplikit.slash.page/ko/ai-integration.html)를 참고해 주세요. 에이전트는 [llms.txt](https://react-simplikit.slash.page/llms.txt)에서도 API 문서를 찾을 수 있어요.

## 문서

해결하려는 문제에 맞는 API는 [문제별 사용법](https://react-simplikit.slash.page/ko/use-cases.html)에서 찾을 수 있어요.

자세한 문서는 [react-simplikit.slash.page](https://react-simplikit.slash.page/ko)를 참고해 주세요.

## 리포지토리 구조

```
packages/
├── react-simplikit/    # 라이브러리
├── codemods/           # @react-simplikit/codemods
└── plugin/             # AI 코딩 에이전트용 스킬
```

## 기여하기

누구나 기여할 수 있어요. 기여하기 전에 [기여 가이드](https://react-simplikit.slash.page/ko/contributing.html)를 확인해 주세요.

## 라이선스

MIT © Viva Republica, Inc. 자세한 내용은 [LICENSE](./LICENSE)를 참고해 주세요.

<a title="Toss" href="https://toss.im">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://static.toss.im/logos/png/4x/logo-toss-reverse.png">
    <img alt="Toss" src="https://static.toss.im/logos/png/4x/logo-toss.png" width="100">
  </picture>
</a>
