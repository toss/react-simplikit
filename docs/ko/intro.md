---
description: 리액트를 리액트답게 작성하도록 돕는 훅, 컴포넌트, 유틸리티를 소개해요.
---

# react-simplikit 소개

`react-simplikit`은 **리액트를 리액트답게** 작성하도록 돕는 라이브러리예요. 훅과 컴포넌트, 유틸리티를 제공해요.

새로운 패턴을 도입하지 않고 React가 이미 제공하는 방식을 따라요. 타이머나 이벤트 리스너를 등록하고 정리하는 반복 코드는 라이브러리가 처리해요. 그래서 컴포넌트에는 익숙한 React 코드만 남아요.

## 코드로 비교하기

다음은 책 목록을 검색하는 예제예요. 입력한 내용은 즉시 반영하고 목록은 입력이 300ms 동안 멈추면 갱신해요. 첫 번째 탭은 React만 사용한 코드이고 두 번째 탭은 `react-simplikit`을 사용한 코드예요.

`<BookSearch />`를 렌더링하고 `React`를 입력하면 동작을 확인할 수 있어요. Server Components를 사용하는 프레임워크에서는 예제를 Client Component(`'use client'`)에 작성해 주세요.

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

[`useDebouncedValue`](/ko/hooks/useDebouncedValue)는 `query`를 늦게 반영하는 값을 반환해요. 이 값을 `searchQuery`로 사용하고 입력 상태는 그대로 `useState`로 관리해요. 훅은 타이머를 관리하고 컴포넌트가 언마운트되면 대기 중인 갱신을 취소해요.

## 설계 원칙 {#design-principles}

`react-simplikit`의 모든 API는 다음 네 가지 원칙을 따라요.

### React와 같은 방식으로 사용하기

React 개발자에게 익숙한 형태로 API를 제공해요. 상태를 관리하는 훅은 `useState`처럼 튜플을 반환해요. 콜백과 의존성을 받는 훅은 `useEffect`와 같은 순서로 인자를 받아요.

React의 생명주기에도 간섭하지 않아요. React의 기본 동작을 그대로 활용하고 `useMount`나 `useLifecycles` 같은 훅은 제공하지 않아요.

### 작고 명확하게 구현하기

API 하나는 한 가지 역할만 하고 숨겨진 로직이 없어요. 동작을 변경하거나 확장하려면 필요한 동작을 옵션으로 전달해요. 예를 들어 `useIntersectionObserver`는 교차 여부만 감지하고 콜백과 임계값은 사용하는 쪽에서 정해요.

### 모든 환경에서 안정적으로 동작하기

- **테스트**: 모든 함수와 분기를 테스트하고 커버리지를 100%로 유지해요.
- **서버 렌더링**: 서버에서 안전하게 렌더링할 수 있고 하이드레이션 불일치가 생기지 않도록 설계해요.
- **브라우저와 기기**: iOS Safari와 Android Chrome은 비주얼 뷰포트와 온스크린 키보드 정보를 서로 다르게 제공해요. `window.visualViewport` 같은 API가 없는 환경도 있어요. 브라우저 상태를 읽는 훅은 이 차이를 처리하고 API가 없으면 안전한 기본값을 사용해요. 실제 기기에서도 동작을 검증해요.
- **타입**: 파라미터와 옵션, 반환값의 타입을 모두 제공해요. 구현 코드에서는 `any`를 사용하지 않아요. 단, `usePreservedCallback`에 전달하는 콜백처럼 사용자가 전달하는 함수의 파라미터 타입은 예외예요.

### React에만 의존하기

peer dependency인 React 외에는 의존성이 없어요. 트리 셰이킹도 지원해서 가져온 API만 번들에 포함돼요.

## 다음 단계

- [설치하기](/ko/installation): 프로젝트에 `react-simplikit`을 추가해요.
- [문제별 사용법](/ko/use-cases): 해결하려는 문제에 맞는 API를 찾아요.
- [API 레퍼런스](/ko/reference): 모든 훅과 컴포넌트, 유틸리티를 확인해요.
- [기여하기](/ko/contributing): 설계 원칙을 코드에 적용하는 방법을 확인해요.

소스 코드는 [GitHub](https://github.com/toss/react-simplikit)에서 확인할 수 있어요.
