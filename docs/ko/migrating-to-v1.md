---
description: react-simplikit v0에서 v1으로 마이그레이션하는 방법
---

# v1으로 마이그레이션하기

v1에서는 훅 인터페이스를 예측하기 쉽게 정리했어요. 시간 옵션 이름에는 단위를 붙였고 상태 훅은 `[value, actions]`를 반환해요. 값을 받는 훅은 값만 따로 받고 콜백과 deps를 받는 훅은 그 두 인자만 따로 받아요. 나머지 인자는 모두 옵션 객체로 받아요. 대부분 일정한 규칙을 따르는 변경이라 codemod로 자동 변환할 수 있어요.

## 1. codemod 실행하기

codemod를 실행하려면 Node.js 22 이상이 필요해요. `git status`에 변경 사항이 하나라도 있으면 codemod가 실행을 멈춰요. 추적하지 않는 파일도 여기에 포함돼요. 먼저 변경 사항을 커밋하거나 `git stash -u`를 실행해 주세요.

아직 `@react-simplikit/mobile`을 import하고 있다면 `npx @react-simplikit/codemods@latest mobile-to-root .` 명령을 먼저 실행해 주세요. 출력되는 다음 단계를 따른 뒤 결과를 커밋해 주세요.

그다음 프로젝트 루트에서 `v0-to-v1`을 실행해 주세요.

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

`--dry --print`를 함께 넘기면 파일을 수정하지 않고 변경될 내용만 출력해요. codemod는 `react-simplikit`에서 import한 호출만 변환해요.

이름이 바뀐 옵션을 변수로 넘기는 경우처럼 안전하게 변환할 수 없는 코드는 그대로 남겨 둬요. 이런 코드는 `REP`로 시작하는 줄에 파일과 줄 번호를 함께 출력하니 직접 수정해 주세요. 일부 형태는 알림 없이 건너뛰어요. namespace import에서 `const { useTimeout } = simplikit`처럼 훅을 구조 분해해 쓰는 경우가 여기에 해당해요. 전체 목록은 [codemod README](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1)에서 확인할 수 있어요.

codemod는 v0 코드에 한 번만 실행해 주세요. codemod가 변환한 결과에 다시 실행해도 더 바뀌는 부분은 없어요. 하지만 `REP` 줄을 보고 직접 수정한 코드처럼 이미 v1에 맞춘 코드는 다시 변환될 수 있어요.

이어서 패키지를 업그레이드해 주세요. v1에는 React 18 또는 19가 필요해요.

```sh
npm install react-simplikit@1
```

마지막으로 포매터를 실행하고 타입 검사와 테스트를 진행해 주세요. TypeScript 프로젝트라면 v0 형태로 남은 호출은 대부분 타입 검사에서 드러나요.

## 2. codemod가 변환하는 코드

codemod는 아래 표의 v0 코드를 v1 코드로 자동 변환해요.

| 변경                                                              | v0                                                                       | v1                                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `useBooleanState`가 `[value, actions]`를 반환                     | `const [open, setTrue, setFalse, toggle] = useBooleanState()`            | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                      |
| `useStorageState`가 `[value, actions]`를 반환                     | `const [token, setToken, refresh] = useStorageState('token')`            | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`            |
| `useCounter`가 `[value, actions]`를 반환                          | `const { count, increment } = useCounter(0)`                             | `const [count, { increment }] = useCounter(0)`                                         |
| `useInterval`이 옵션 객체 하나를 받음                             | `useInterval(poll, 1000)`                                                | `useInterval({ onTick: poll, delayMs: 1000 })`                                         |
|                                                                   | `useInterval(poll, { delay: 1000, immediate: true })`                    | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                        |
| `useTimeout`이 옵션 객체 하나를 받음                              | `useTimeout(close, 3000)`                                                | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                      |
| 콜백까지 옵션 객체 하나로 받음                                    | `useLongPress(open, { delay: 500 })`                                     | `useLongPress({ onLongPress: open, delayMs: 500 })`                                    |
|                                                                   | `useIntersectionObserver(onIntersect, { threshold: 0.5 })`               | `useIntersectionObserver({ onIntersect, threshold: 0.5 })`                             |
|                                                                   | `usePreservedCallback(submit)`                                           | `usePreservedCallback({ callback: submit })`                                           |
| 값이나 콜백과 deps 뒤에 오는 인자를 옵션 객체로 받음              | `useInputState('', trim)`                                                | `useInputState('', { transformValue: trim })`                                          |
|                                                                   | `usePrevious(user, isSameUser)`                                          | `usePrevious(user, { equalityFn: isSameUser })`                                        |
|                                                                   | `usePreservedReference(filters, isSame)`                                 | `usePreservedReference(filters, { equalityFn: isSame })`                               |
|                                                                   | `useOutsideClickEffect(element, close)`                                  | `useOutsideClickEffect(element, { onOutsideClick: close })`                            |
|                                                                   | `useDebouncedValue(query, 300)`                                          | `useDebouncedValue(query, { debounceMs: 300 })`                                        |
|                                                                   | `useThrottledValue(scrollY, 100)`                                        | `useThrottledValue(scrollY, { throttleMs: 100 })`                                      |
|                                                                   | `useConditionalEffect(effect, deps, isChanged)`                          | `useConditionalEffect(effect, deps, { condition: isChanged })`                         |
| 시간 옵션 이름이 `Ms`로 끝남                                      | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`         | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                          |
|                                                                   | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`           | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`                       |
|                                                                   | `<ImpressionArea timeThreshold={1000}>`                                  | `<ImpressionArea timeThresholdMs={1000}>`                                              |
|                                                                   | `useAvoidKeyboard({ transitionDuration: 300 })`                          | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                      |
| 디바운스와 스로틀 콜백 훅이 `onChange` 대신 `callback`을 받음     | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`           | `useThrottledCallback({ callback: save, throttleMs: 500 })`                            |
| 디바운스와 스로틀 콜백 훅이 감싸는 함수의 타입을 타입 인자로 받음 | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })` | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })` |
| 스로틀 훅의 `edges`가 `leading`과 `trailing`으로 바뀜             | `useThrottle(fn, 100, { edges: ['leading'] })`                           | `useThrottle(fn, 100, { leading: true, trailing: false })`                             |
| `useDoubleClick`의 옵션 이름이 바뀜                               | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`       | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`               |

## 3. 직접 확인할 변경

아래 변경은 코드 형태가 그대로지만 동작이 달라져요. 그래서 codemod로 변환할 수 없어요.

### 고정된 값으로 시작하는 브라우저 훅

아래 표의 브라우저 훅은 클라이언트의 첫 렌더링에서 서버와 같은 값을 반환하고 마운트한 뒤에 브라우저 값을 읽어요. 이 변경으로 hydration mismatch는 사라지지만 첫 렌더링에서 브라우저 값을 읽던 코드는 이제 아래 표의 값을 받아요.

| 훅                   | 첫 렌더링 값                                      |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState`의 JSON 값 검사

`serializer`와 `deserializer` 없이 `Date`나 `Map`이나 `NaN`처럼 JSON으로 표현할 수 없는 값을 설정하면 이제 에러를 던져요. 함수를 담은 객체도 마찬가지예요. 전에는 JSON 변환으로 형태가 바뀐 값을 그대로 저장했지만 이제는 문제가 된 값의 경로를 에러에 담아 알려요. 저장소에 값이 이미 있어도 마운트할 때 `defaultValue`를 같은 방식으로 검사해요.

이런 값을 저장하려면 `serializer`와 `deserializer`를 함께 넘겨 주세요. 둘 중 하나만 넘기면 타입 에러가 발생하고 런타임에서는 무시돼요.

상태 타입도 `Serializable<T>`에서 `T`로 바뀌었어요. 그래서 `defaultValue: null`을 넘긴 `useStorageState<string | null>`의 상태 타입이 `string`에서 `string | null`로 바뀌어요.

`refresh`는 0.4.2부터 저장소에 값을 쓰지 않아요. v1에서는 저장된 문자열이 바뀌지 않았더라도 값을 다시 역직렬화해요.

### 구독 직후 콜백을 실행하는 `subscribeKeyboardHeight`

이제 구독하자마자 콜백을 한 번 실행해요. v0과 같은 동작이 필요하면 `immediate: false`를 넘겨 주세요. codemod는 `immediate`를 지정하지 않은 호출마다 `REP` 줄을 출력해요. 새 동작을 그대로 쓰려면 호출을 수정하지 않아도 돼요.

### 같은 값으로도 다시 실행하는 `useDebouncedCallback`과 `useThrottledCallback`

이제 콜백에 마지막으로 넘긴 값과 같은 값으로 호출해도 실행을 건너뛰지 않아요. `setQuery` 같은 상태 setter는 결과가 달라지지 않아요. 하지만 로그를 남기거나 요청을 보내는 것처럼 부수 효과가 있는 함수는 같은 값으로 한 번 더 실행돼요. 건너뛰는 동작이 필요했다면 그 함수 안에서 값을 직접 비교해 주세요.

### `Object.is`로 비교하는 `usePrevious`

`usePrevious`의 기본 비교 방식이 `===`에서 `Object.is`로 바뀌었어요. 이제 `NaN`으로 다시 렌더링해도 이전 값을 덮어쓰지 않아요. `0`과 `-0`이 번갈아 들어오면 값이 바뀐 것으로 판단해요.

### 옵션이 바뀌면 watch를 다시 시작하는 `useGeolocation`

`startTracking()`으로 시작한 watch는 이제 `enableHighAccuracy`나 `maximumAge`나 `timeout`이 바뀌면 새 옵션으로 다시 시작해요. `mountBehavior: 'watch'`의 기존 동작과 같아요. 전에는 직접 멈췄다가 다시 시작하기 전까지 처음 시작할 때의 옵션을 계속 사용했어요.

### effect가 다시 실행되면 노출 시작을 다시 알리는 `useImpressionRef`와 `ImpressionArea`

`<Activity mode="hidden">` 안에서처럼 상태는 유지한 채 effect만 정리됐다가 다시 실행되는 경우가 있어요. 이때 정리 단계에서 노출 종료를 알렸다면 이제 요소가 다시 보일 때 `onImpressionStart`를 한 번 더 호출해요. 전에는 이 노출 시작을 알리지 않았어요.

## deprecated된 이름

아래 이름은 v1에서도 그대로 동작하고 에디터에는 deprecated 안내만 표시돼요. 인자도 그대로예요. `useThrottle`의 `edges` 옵션만 2단계 표처럼 바뀌는데 이 변경은 codemod가 자동으로 변환해요. 새 이름으로는 편할 때 바꿔 주세요.

| deprecated                 | 대체할 이름                                                          |
| -------------------------- | -------------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                    |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                            |
| `useDebounce`              | `useDebouncedCallback`<br>`useDebouncedState`<br>`useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`<br>`useThrottledState`<br>`useThrottledValue` |

`usePageVisibilityEffect`는 콜백을 옵션 객체의 `onChange`로 받아요. 그래서 `useVisibilityEvent(callback, { immediate: true })`는 `usePageVisibilityEffect({ onChange: callback, immediate: true })`가 돼요. `useDebouncedCallback`과 `useThrottledCallback`도 옵션 객체 하나를 받아요. `useDebounce(search, 300)`은 `useDebouncedCallback({ callback: search, debounceMs: 300 })`으로 바꾸고 `useThrottle(track, 100)`은 `useThrottledCallback({ callback: track, throttleMs: 100 })`으로 바꿔 주세요.

전체 변경 사항은 [v1.0.0 로드맵](https://github.com/toss/react-simplikit/issues/533)과 [변경 기록](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md)에서 확인할 수 있어요.
