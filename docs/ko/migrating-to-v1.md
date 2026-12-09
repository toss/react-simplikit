---
description: react-simplikit v0에서 v1로 업그레이드하기
---

# v1로 업그레이드하기

v1에서는 훅 인터페이스를 예측하기 쉽게 정리했어요. 시간 옵션 이름에 단위를 붙이고, 값, 또는 콜백과 그 deps를 뺀 나머지 인자는 모두 옵션 객체로 받고, 상태 훅은 `[value, actions]`를 반환해요. 대부분 기계적으로 바꿀 수 있는 변경이라 codemod가 대신 고쳐 줘요.

## 1. codemod 실행하기

codemod를 실행하려면 Node.js 22 이상이 필요해요. 추적되지 않는 파일을 포함해 `git status`에 변경이 하나라도 보이면 codemod가 멈추니, 먼저 변경 사항을 커밋하거나 `git stash -u`를 실행하세요. 아직 `@react-simplikit/mobile`을 import하고 있다면 `npx @react-simplikit/codemods@latest mobile-to-root .` 명령을 실행하고, 출력된 다음 단계를 따른 뒤 결과를 커밋하세요.

이제 프로젝트 루트에서 `v0-to-v1`을 실행하세요.

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

`--dry --print`를 붙이면 파일을 고치지 않고 바뀔 내용만 보여 줘요. codemod는 `react-simplikit`에서 import한 호출만 고쳐요.

이름이 바뀐 옵션을 변수로 넘기는 경우처럼 안전하게 고칠 수 없는 코드는 그대로 두고, `REP`로 시작하는 줄에 파일과 줄 번호를 함께 보여 줘요. 이 부분은 직접 고치세요. namespace import에서 `const { useTimeout } = simplikit`처럼 훅을 꺼내 쓰는 경우 같은 몇 가지 형태는 알림 없이 건너뛰는데, [codemod README](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1)에 목록이 있어요. codemod는 v0 코드에 한 번만 실행하세요. codemod가 고친 결과에 다시 실행하면 더 바뀌는 것이 없지만, `REP` 줄을 보고 직접 고친 부분처럼 이미 손으로 v1에 맞춘 코드는 codemod가 다시 바꿔 버릴 수 있어요.

이어서 업그레이드하세요. v1에는 React 18이나 19가 필요해요.

```sh
npm install react-simplikit@1
```

그다음 포매터와 타입 체커, 테스트를 실행하세요. TypeScript에서는 v0 모양으로 남은 호출을 타입 체커가 대부분 잡아 줘요.

## 2. codemod가 고치는 것

| 변경                                                                                      | v0                                                                                                      | v1                                                                                                          |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `useBooleanState`가 `[value, actions]`를 반환                                             | `const [open, setTrue, setFalse, toggle] = useBooleanState()`                                           | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                                           |
| `useStorageState`가 `[value, actions]`를 반환                                             | `const [token, setToken, refresh] = useStorageState('token')`                                           | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`                                 |
| `useCounter`가 `[value, actions]`를 반환                                                  | `const { count, increment } = useCounter(0)`                                                            | `const [count, { increment }] = useCounter(0)`                                                              |
| `useInterval`이 옵션 객체 하나를 받음                                                     | `useInterval(poll, 1000)`                                                                               | `useInterval({ onTick: poll, delayMs: 1000 })`                                                              |
|                                                                                           | `useInterval(poll, { delay: 1000, immediate: true })`                                                   | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                                             |
| `useTimeout`이 옵션 객체 하나를 받음                                                      | `useTimeout(close, 3000)`                                                                               | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                                           |
| `useLongPress`, `useIntersectionObserver`, `usePreservedCallback`이 옵션 객체 하나를 받음 | `useLongPress(open, { delay: 500 })`                                                                    | `useLongPress({ onLongPress: open, delayMs: 500 })`                                                         |
|                                                                                           | `useIntersectionObserver(onIntersect, { threshold: 0.5 })`                                              | `useIntersectionObserver({ onIntersect, threshold: 0.5 })`                                                  |
|                                                                                           | `usePreservedCallback(submit)`                                                                          | `usePreservedCallback({ callback: submit })`                                                                |
| 값, 또는 콜백과 deps 뒤의 인자가 옵션 객체로 들어감                                       | `useInputState('', trim)`                                                                               | `useInputState('', { transformValue: trim })`                                                               |
|                                                                                           | `usePrevious(user, isSameUser)`                                                                         | `usePrevious(user, { equalityFn: isSameUser })`                                                             |
|                                                                                           | `usePreservedReference(filters, isSame)`                                                                | `usePreservedReference(filters, { equalityFn: isSame })`                                                    |
|                                                                                           | `useOutsideClickEffect(element, close)`                                                                 | `useOutsideClickEffect(element, { onOutsideClick: close })`                                                 |
|                                                                                           | `useDebouncedValue(query, 300)`                                                                         | `useDebouncedValue(query, { debounceMs: 300 })`                                                             |
|                                                                                           | `useThrottledValue(scrollY, 100)`                                                                       | `useThrottledValue(scrollY, { throttleMs: 100 })`                                                           |
|                                                                                           | `useConditionalEffect(effect, deps, isChanged)`                                                         | `useConditionalEffect(effect, deps, { condition: isChanged })`                                              |
| 시간 옵션 이름이 `Ms`로 끝남                                                              | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`                                        | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                                               |
|                                                                                           | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`, `<ImpressionArea timeThreshold={1000}>` | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`, `<ImpressionArea timeThresholdMs={1000}>` |
|                                                                                           | `useAvoidKeyboard({ transitionDuration: 300 })`                                                         | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                                           |
| `useDebouncedCallback`, `useThrottledCallback`이 `onChange` 대신 `callback`을 받음        | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`                                          | `useThrottledCallback({ callback: save, throttleMs: 500 })`                                                 |
| `useDebouncedCallback`, `useThrottledCallback`이 감싸는 함수의 타입을 받음                | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })`                                | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })`                      |
| 스로틀 훅의 `edges`가 `leading`과 `trailing`으로 바뀜                                     | `useThrottle(fn, 100, { edges: ['leading'] })`                                                          | `useThrottle(fn, 100, { leading: true, trailing: false })`                                                  |
| `useDoubleClick`의 옵션 이름이 바뀜                                                       | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`                                      | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`                                    |

## 3. 직접 확인할 것

아래 변경은 코드는 그대로인데 동작이 달라져요. 그래서 codemod로 고칠 수 없어요.

### 고정된 값으로 시작하는 브라우저 훅

`useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility`, `useSafeAreaInset`은 클라이언트의 첫 렌더링에서 서버와 같은 값을 반환하고, 브라우저 값은 마운트한 뒤에 들어와요. 덕분에 hydration mismatch가 사라지지만, 첫 렌더링에서 브라우저 값을 읽던 코드는 이제 아래 표의 값을 받아요.

| 훅                   | 첫 렌더링 값                                      |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState`의 JSON 값 검사

`serializer`와 `deserializer` 없이 `Date`, `Map`, `NaN`, 함수를 담은 객체처럼 JSON으로 표현할 수 없는 값을 설정하면, 이제 JSON 변환으로 형태가 바뀐 값을 저장하지 않고 문제가 된 값의 경로와 함께 에러를 던져요. 저장소에 이미 값이 있어도 마운트할 때 `defaultValue`를 같은 방식으로 검사해요. 이런 값은 `serializer`와 `deserializer`를 함께 넘겨서 저장하세요. 둘은 반드시 함께 넘겨야 하고, 하나만 넘기면 타입 에러가 나며 런타임에서는 무시돼요. 상태의 타입도 `Serializable<T>`에서 `T`로 바뀌어서, `defaultValue: null`을 넘긴 `useStorageState<string | null>`의 상태 타입은 `string`이 아니라 `string | null`이 돼요. `refresh`는 0.4.2부터 저장소에 쓰지 않고, 이제는 저장된 문자열이 그대로여도 값을 다시 역직렬화해요.

### 구독하자마자 콜백을 실행하는 `subscribeKeyboardHeight`

이제 구독하자마자 콜백이 한 번 실행돼요. v0처럼 동작하게 하려면 `immediate: false`를 넘기세요. codemod는 `immediate`를 지정하지 않은 호출마다 `REP` 줄을 보여 줘요. 새 동작을 원하면 호출을 그대로 두세요.

### 같은 값도 다시 실행하는 `useDebouncedCallback`, `useThrottledCallback`

이제 훅이 콜백에 마지막으로 넘긴 값과 같은 값으로 호출해도 건너뛰지 않아요. `setQuery` 같은 상태 setter는 결과가 같지만, 로그나 요청을 보내는 함수처럼 부수 효과가 있는 함수는 같은 값으로 한 번 더 실행돼요. 건너뛰는 동작에 기대고 있었다면 그 함수 안에서 값을 직접 비교하세요.

### `Object.is`로 비교하는 `usePrevious`

`usePrevious`의 기본 비교가 `===`에서 `Object.is`로 바뀌었어요. 이제 `NaN`을 다시 렌더링해도 이전 값을 덮어쓰지 않고, `0`과 `-0` 사이를 오가는 것도 값이 바뀐 것으로 봐요.

### 옵션이 바뀌면 수동 watch를 다시 시작하는 `useGeolocation`

`startTracking()`으로 시작한 watch는 이제 `enableHighAccuracy`, `maximumAge`, `timeout`이 바뀌면 새 옵션으로 다시 시작해요. `mountBehavior: 'watch'`가 원래 하던 동작과 같아요. 전에는 직접 멈췄다가 다시 시작하기 전까지 시작할 때의 옵션을 계속 썼어요.

### effect가 다시 실행되면 노출 시작을 다시 알리는 `useImpressionRef`, `ImpressionArea`

`<Activity mode="hidden">` 안에서처럼 상태는 그대로 둔 채 effect만 정리됐다가 다시 실행될 때, 정리하면서 노출 종료를 알렸다면 이제 요소가 다시 보일 때 `onImpressionStart`가 한 번 더 호출돼요. 전에는 이 노출 시작을 알리지 않았어요.

## deprecated된 이름

아래 이름은 v1에서도 그대로 동작하고, 에디터에 deprecated 안내만 보여요. 인자도 그대로인데, `useThrottle`의 `edges` 옵션만 2단계 표처럼 바뀌고 이 변경은 codemod가 대신 해 줘요. 편할 때 바꾸면 돼요.

| deprecated                 | 대신 쓸 이름                                                     |
| -------------------------- | ---------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                        |
| `useDebounce`              | `useDebouncedCallback`, `useDebouncedState`, `useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`, `useThrottledState`, `useThrottledValue` |

`usePageVisibilityEffect`는 콜백을 옵션 객체의 `onChange`로 받아요. 그래서 `useVisibilityEvent(callback, { immediate: true })`는 `usePageVisibilityEffect({ onChange: callback, immediate: true })`가 돼요. `useDebouncedCallback`과 `useThrottledCallback`도 옵션 객체 하나를 받아서, `useDebounce(search, 300)`은 `useDebouncedCallback({ callback: search, debounceMs: 300 })`으로, `useThrottle(track, 100)`은 `useThrottledCallback({ callback: track, throttleMs: 100 })`으로 바꿔요.

전체 변경 사항은 [v1.0.0 로드맵](https://github.com/toss/react-simplikit/issues/533)과 [변경 기록](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md)에서 볼 수 있어요.
