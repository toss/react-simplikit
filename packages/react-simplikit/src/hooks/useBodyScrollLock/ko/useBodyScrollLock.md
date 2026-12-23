# useBodyScrollLock

`useBodyScrollLock`은 컴포넌트가 마운트되어 있는 동안 body 스크롤을 잠그는 React 훅이에요. 마운트될 때 자동으로 잠그고 언마운트될 때 해제해요. 모달이나 드로어처럼 뒤에 있는 페이지가 스크롤되지 않아야 하는 오버레이 컴포넌트에 유용해요.

## 인터페이스

```ts
function useBodyScrollLock(options?: Object): void;
```

### 파라미터

<Interface
  name="options"
  type="Object"
  description="스크롤 잠금 옵션이에요."
  :nested="[
    {
      name: 'options.enabled',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        'body 스크롤을 잠글지 여부예요. <code>false</code>로 바꾸면 컴포넌트를 언마운트하지 않아도 잠금이 해제돼요.',
    },
    {
      name: 'options.reserveScrollbarGap',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'body 스크롤이 잠겨 있는 동안 스크롤바 폭을 body의 <code>padding-right</code>로 유지해서, 스크롤바가 사라져도 페이지가 옆으로 밀리지 않게 해요.',
    },
  ]"
/>

### 반환 값

이 함수는 아무것도 반환하지 않아요.

## 예시

### 기본 사용법

```tsx
function Modal() {
  useBodyScrollLock();
  return <div className="modal">Modal content</div>;
}
```

### 계속 마운트되어 있는 오버레이

```tsx
function Drawer({ isOpen }: { isOpen: boolean }) {
  useBodyScrollLock({ enabled: isOpen });
  return (
    <aside className={isOpen ? 'drawer open' : 'drawer'}>Drawer content</aside>
  );
}
```

### 스크롤바가 사라져도 페이지가 밀리지 않게 하기

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
  return <div className="modal">Modal content</div>;
}
```

### 중첩 모달

```tsx
// 모달과 다이얼로그가 각각 잠가요. 다이얼로그를 닫아도 모달이 열려 있으면 body는 잠긴 채로 있어요
function Modal() {
  useBodyScrollLock();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="modal">
      <button onClick={() => setConfirming(true)}>Delete</button>
      {confirming && <ConfirmDialog onClose={() => setConfirming(false)} />}
    </div>
  );
}

function ConfirmDialog({ onClose }: { onClose: () => void }) {
  useBodyScrollLock();
  return <button onClick={onClose}>Cancel</button>;
}
```

## 참고사항

- **SSR 안전성**: 잠금은 클라이언트에서만 실행되는 `useEffect` 안에서 적용돼요. 그래서 서버 사이드 렌더링(SSR) 중에도 안전하게 사용할 수 있어요.
- **자동 정리**: 컴포넌트가 언마운트될 때 스크롤 잠금이 해제돼요.
- **여러 모달**: 이 훅으로 잠근 컴포넌트가 여러 개 있으면 마지막 잠금이 풀릴 때까지 `body`가 잠겨 있어요. 잠금 횟수는 이 훅만 세기 때문에, `disableBodyScrollLock`을 직접 호출하면 남은 잠금과 관계없이 해제돼요.
- **스크롤바 공간**: `reserveScrollbarGap`을 켜면 잠겨 있는 동안 `body`의 `padding-right`가 스크롤바 폭만큼 늘어나고, 잠금을 해제하면 이전 inline 값으로 돌아가요. `scrollbar-gutter: stable`처럼 잠겨 있는 동안에도 스크롤바 공간이 남는 페이지에는 아무것도 더하지 않아요. 이미 스크롤바 때문에 `body`에 직접 padding을 주는 페이지는 공간이 두 번 확보되지 않도록 이 옵션을 꺼 두세요. `position: fixed` 요소는 움직이지 않아요.
- **잠금 방식**: `enableBodyScrollLock`이 `body`를 `position: fixed`와 `overflow: hidden`으로 고정하고 스크롤 위치를 data 속성에 저장해요. `disableBodyScrollLock`이 잠그기 전에 `body`에 있던 inline 스타일을 되돌려요. 잠겨 있는 동안 다른 코드가 바꾼 스타일은 그대로 둬요. 루트 요소(`html`)에 `scroll-behavior: smooth`가 있어도 저장한 위치로 바로 이동해요.
