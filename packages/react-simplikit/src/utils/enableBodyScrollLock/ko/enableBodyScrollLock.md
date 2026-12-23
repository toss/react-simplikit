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

- **스크롤바 공간**: 이미 스크롤바 때문에 `body`에 padding을 주는 페이지에서는 `reserveScrollbarGap`을 꺼 두세요. `body`에만 padding을 더하기 때문에 `position: fixed`나 `position: absolute` 요소는 여전히 밀릴 수 있어요.
