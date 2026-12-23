# enableBodyScrollLock

`enableBodyScrollLock`은 body 스크롤을 잠그는 유틸리티 함수예요. body에 고정 위치(fixed positioning)를 적용해서 스크롤되지 않게 막아요. 모달, 드로어 같은 오버레이 컴포넌트를 열 때 유용해요.

SSR 환경에서 호출해도 안전해요. 서버에서는 아무 동작도 하지 않아요. 잠금을 해제하기 전까지는 다시 호출해도 아무 효과가 없어요.

## 인터페이스

```ts
function enableBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
```

### 파라미터

<Interface
  name="options"
  type="EnableBodyScrollLockOptions"
  description="잠금 옵션이에요."
  :nested="[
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

<Interface name="" type="void" description="" />

## 예시

```tsx
// 모달이 열릴 때
enableBodyScrollLock();

// 모달이 닫힐 때
disableBodyScrollLock();
```

### 스크롤바가 사라져도 페이지가 밀리지 않게 하기

```tsx
enableBodyScrollLock({ reserveScrollbarGap: true });
```

## 참고사항

- **스크롤바 공간**: `reserveScrollbarGap`을 켜면 잠겨 있는 동안 `body`의 `padding-right`가 스크롤바 폭만큼 늘어나고, 잠금을 해제하면 이전 inline 값으로 돌아가요. `scrollbar-gutter: stable`처럼 잠겨 있는 동안에도 스크롤바 공간이 남는 페이지에는 아무것도 더하지 않아요. 이미 스크롤바 때문에 `body`에 직접 padding을 주는 페이지는 공간이 두 번 확보되지 않도록 이 옵션을 꺼 두세요. `position: fixed` 요소는 움직이지 않아요.
