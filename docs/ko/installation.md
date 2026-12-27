---
description: react-simplikit 설치 방법
---

# 설치하기

사용하는 패키지 매니저로 [npm](https://npmjs.com/package/react-simplikit)에서 `react-simplikit`을 설치할 수 있어요.

::: code-group

```sh [npm]
npm install react-simplikit
```

```sh [pnpm]
pnpm add react-simplikit
```

```sh [yarn]
yarn add react-simplikit
```

```sh [bun]
bun add react-simplikit
```

:::

## 요구사항

- React 18 또는 19
- TypeScript 4.7 이상 (권장)

## 사용법

패키지에서 훅을 직접 import해 주세요.

```tsx
import { useToggle } from 'react-simplikit';
```

트리 셰이킹을 지원하므로 가져온 API만 번들에 포함돼요.

바로 실행할 수 있는 예제는 [문제별 사용법](/ko/use-cases)에서, 전체 API는 [API 레퍼런스](/ko/reference)에서 확인할 수 있어요.

Claude Code나 Codex에서는 [react-simplikit 플러그인](/ko/ai-integration)을, 다른 코딩 에이전트에서는 에이전트 스킬을 설치할 수 있어요. 설치하면 에이전트가 로직을 직접 구현하지 않고 `react-simplikit`에서 알맞은 API를 선택해요.
