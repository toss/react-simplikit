# useMediaQuery

`useMediaQuery`는 문서가 CSS 미디어 쿼리와 일치하는지 알려주는 리액트 훅이에요. 결과가 바뀔 때만 다시 렌더링해서, `resize` 이벤트마다 창 크기를 비교하는 방식보다 비용이 적어요. 화면 크기에 따라 다른 컴포넌트를 렌더링하거나, 터치 기기에서만 동작하는 인터랙션을 넣거나, `prefers-reduced-motion`을 따르는 애니메이션을 만들 때처럼 결과에 따라 렌더링하거나 실행할 내용이 달라질 때 사용해요. 스타일만 바꾼다면 CSS를 사용하는 편이 좋아요.

## 인터페이스

```ts
function useMediaQuery(query: string, options?: UseMediaQueryOptions): boolean;
```

### 파라미터

<Interface
  required
  name="query"
  type="string"
  description="일치 여부를 확인할 미디어 쿼리예요. 예: <code>'(max-width: 768px)'</code>"
/>

<Interface
  name="options"
  type="UseMediaQueryOptions"
  description="훅의 옵션이에요."
  :nested="[
    {
      name: 'options.defaultValue',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        '쿼리를 평가할 수 없을 때 반환하는 값이에요. 서버 사이드 렌더링 중, 하이드레이션 중, <code>window.matchMedia</code>가 없는 환경이 해당해요.',
    },
  ]"
/>

### 반환 값

<Interface
  name=""
  type="boolean"
  description="문서가 현재 미디어 쿼리와 일치하면 <code>true</code>를, 그렇지 않으면 <code>false</code>를 반환해요."
/>

## 예시

### 화면 크기에 따라 다른 컴포넌트 렌더링하기

```tsx
import { useMediaQuery } from 'react-simplikit';

function Menu() {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return isMobile ? <BottomSheetMenu /> : <DropdownMenu />;
}
```

### 모션 줄이기 설정 따르기

```tsx
import { useMediaQuery } from 'react-simplikit';

function Confetti() {
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
    { defaultValue: true }
  );

  if (prefersReducedMotion) {
    return null;
  }

  return <ConfettiAnimation />;
}
```

## 참고사항

- **SSR 안전성**: 서버 렌더링과 하이드레이션 렌더링 모두 `defaultValue`를 반환해서 마크업이 항상 일치해요. 하이드레이션 직후에 실제 값으로 바뀌어요.
- **이후 마운트에서 깜빡임 없음**: 하이드레이션 이후에 마운트되는 컴포넌트나 클라이언트 전용 앱에서는 첫 렌더링부터 실제 값을 반환해요.
