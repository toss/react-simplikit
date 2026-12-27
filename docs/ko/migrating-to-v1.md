---
description: react-simplikit v0에서 v1으로 마이그레이션하는 방법
---

# v1으로 마이그레이션하기

v1에서는 훅 인터페이스를 예측하기 쉽게 정리했어요. 대부분 일정한 규칙을 따르는 변경이라 codemod로 자동 변환할 수 있어요.

## 1. codemod 실행하기

codemod를 실행하려면 Node.js 22 이상이 필요해요. 추적하지 않는 파일을 포함해 `git status`에 변경 사항이 있으면 codemod가 실행을 중단해요. 먼저 커밋하거나 `git stash -u`를 실행해 주세요.

아직 `@react-simplikit/mobile`을 import하고 있다면 `npx @react-simplikit/codemods@latest mobile-to-root .`를 먼저 실행해 주세요. 출력되는 안내에 따라 나머지 단계를 진행한 뒤 결과를 커밋해 주세요.

이후 프로젝트 루트에서 `v0-to-v1`을 실행해 주세요.

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

`--from`을 생략하면 codemod는 프로젝트에 설치된 `react-simplikit` 버전을 읽고 해당 버전의 콜백 실행 시점을 유지하도록 코드를 변환해요. 다음 경우에는 `--from 0.0.42`처럼 업그레이드하기 전에 사용하던 버전을 직접 전달해 주세요.

- `mobile-to-root`를 실행한 경우: `react-simplikit`이 `^0.2.0`으로 올라갈 수 있어요. `mobile-to-root`를 실행하기 전에 사용하던 버전을 전달해 주세요.
- 설치된 버전을 찾지 못했거나 v1이 설치되어 있어 codemod가 실행을 중단한 경우: Yarn PnP 프로젝트에서 `npx`로 실행하면 설치된 버전을 찾지 못해요.

버전이 여러 개라서 실행을 중단한 경우에는 워크스페이스마다 따로 실행해 주세요.

`--dry --print`를 함께 전달하면 파일을 수정하지 않고 변경될 내용만 출력해요. codemod는 `react-simplikit`에서 import한 훅의 호출만 변환해요.

이름이 변경된 옵션을 변수에 담아 전달하는 경우처럼 안전하게 변환할 수 없는 코드는 변경하지 않고 `REP` 줄에 파일과 줄 번호를 출력해요. 이 코드는 직접 수정해 주세요. namespace import에서 `const { useTimeout } = simplikit`로 훅을 구조 분해하는 경우처럼 `REP` 줄을 출력하지 않고 변환에서 제외하는 형태도 있어요. 전체 목록은 [codemod README](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1)에서 확인할 수 있어요.

codemod는 v0 코드에 한 번만 실행해 주세요. 이미 v1 형태로 직접 수정한 코드가 잘못 변환될 수 있기 때문이에요.

이어서 패키지를 업그레이드해 주세요. v1에는 React 18 또는 19가 필요해요.

```sh
npm install react-simplikit@1
```

마지막으로 포매터를 실행하고 타입 검사와 테스트를 진행해 주세요. TypeScript 프로젝트라면 v0 형태로 남은 호출은 대부분 타입 검사에서 에러로 확인할 수 있어요.

## 2. codemod가 변환하는 코드

codemod는 아래 표의 v0 코드를 v1 코드로 자동 변환해요.

| 변경                                                                                        | v0                                                                       | v1                                                                                     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `useBooleanState`가 `[value, actions]`를 반환                                               | `const [open, setTrue, setFalse, toggle] = useBooleanState()`            | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                      |
| `useStorageState`가 `[value, actions]`를 반환                                               | `const [token, setToken, refresh] = useStorageState('token')`            | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`            |
| `useCounter`가 `[value, actions]`를 반환                                                    | `const { count, increment } = useCounter(0)`                             | `const [count, { increment }] = useCounter(0)`                                         |
| `useInterval`이 옵션 객체 하나를 받음                                                       | `useInterval(poll, 1000)`                                                | `useInterval({ onTick: poll, delayMs: 1000 })`                                         |
|                                                                                             | `useInterval(poll, { delay: 1000, immediate: true })`                    | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                        |
| `useTimeout`이 옵션 객체 하나를 받음                                                        | `useTimeout(close, 3000)`                                                | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                      |
| `useLongPress`와 `useIntersectionObserver`와 `usePreservedCallback`이 옵션 객체 하나를 받음 | `useLongPress(open, { delay: 500 })`                                     | `useLongPress({ onLongPress: open, delayMs: 500 })`                                    |
|                                                                                             | `useIntersectionObserver(onIntersect)`                                   | `useIntersectionObserver({ onIntersect })`                                             |
|                                                                                             | `usePreservedCallback(submit)`                                           | `usePreservedCallback({ callback: submit })`                                           |
| 값 다음에 오는 인자, 콜백과 의존성 배열 다음에 오는 인자를 옵션 객체로 받음                 | `useInputState('', trim)`                                                | `useInputState('', { transformValue: trim })`                                          |
|                                                                                             | `usePrevious(user, isSameUser)`                                          | `usePrevious(user, { equalityFn: isSameUser })`                                        |
|                                                                                             | `usePreservedReference(filters, isSame)`                                 | `usePreservedReference(filters, { equalityFn: isSame })`                               |
|                                                                                             | `useOutsideClickEffect(element, close)`                                  | `useOutsideClickEffect(element, { onOutsideClick: close })`                            |
|                                                                                             | `useDebouncedValue(query, 300)`                                          | `useDebouncedValue(query, { debounceMs: 300 })`                                        |
|                                                                                             | `useThrottledValue(scrollY, 100)`                                        | `useThrottledValue(scrollY, { throttleMs: 100 })`                                      |
|                                                                                             | `useConditionalEffect(effect, deps, isChanged)`                          | `useConditionalEffect(effect, deps, { condition: isChanged })`                         |
| 시간 옵션 이름이 `Ms`로 끝남                                                                | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`         | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                          |
|                                                                                             | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`           | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`                       |
|                                                                                             | `<ImpressionArea timeThreshold={1000}>`                                  | `<ImpressionArea timeThresholdMs={1000}>`                                              |
|                                                                                             | `useAvoidKeyboard({ transitionDuration: 300 })`                          | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                      |
| `useDebouncedCallback`과 `useThrottledCallback`이 `onChange` 대신 `callback`을 받음         | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`           | `useThrottledCallback({ callback: save, throttleMs: 500 })`                            |
| `useDebouncedCallback`과 `useThrottledCallback`이 감싸는 함수의 타입을 타입 인자로 받음     | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })` | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })` |
| 스로틀 훅의 `edges`가 `leading`과 `trailing`으로 변경됨                                     | `useThrottle(fn, 100, { edges: ['leading'] })`                           | `useThrottle(fn, 100, { leading: true, trailing: false })`                             |
| `useDoubleClick`의 옵션 이름이 변경됨                                                       | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`       | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`               |

0.4.1보다 낮은 버전에서는 아래 콜백이 v1보다 더 자주 실행돼요. codemod는 업그레이드하기 전 버전의 실행 시점을 유지하는 코드를 추가해요. v0의 실행 시점을 유지할 필요가 없다면 `--from 0.4.1`을 전달해 주세요.

| 콜백                                                            | 해당하는 v0 버전 | v0의 실행 시점                     | v1의 실행 시점                         |
| --------------------------------------------------------------- | ---------------- | ---------------------------------- | -------------------------------------- |
| `enabled`를 함께 전달한 `useInterval`의 `immediate` 실행        | 0.0.51 미만      | 활성화될 때마다                    | 처음 활성화될 때만                     |
| 렌더링 중에 생성한 옵션 객체를 전달한 `useIntersectionObserver` | 0.3.0 미만       | 요소가 노출된 동안 렌더링될 때마다 | 요소의 노출 여부나 옵션 값이 변경될 때 |
| `useVisibilityEvent`의 `immediate` 실행                         | 0.4.1 미만       | 콜백이 변경될 때마다               | 마운트될 때 한 번                      |

`useIntersectionObserver`와 `useVisibilityEvent`는 콜백을 다시 실행해도 결과가 같으면 codemod가 실행 시점을 유지하는 코드를 추가하지 않아요. 이 코드를 추가할 수 없는 호출은 `REP` 줄에 출력해요.

## 3. 직접 확인할 변경

아래 변경은 코드가 같아도 동작이 달라지므로 codemod로 변환할 수 없어요. v0 버전이 적힌 변경은 그보다 낮은 버전에서 업그레이드할 때만 해당해요.

### 고정된 값으로 시작하는 브라우저 훅

아래 훅은 서버와 클라이언트의 첫 렌더링에서 같은 값을 반환하고 마운트된 뒤에 브라우저 값을 읽어요. 첫 렌더링에서 브라우저 값을 읽던 코드는 이제 아래 값을 받아요.

| 훅                   | 첫 렌더링 값                                      |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState`의 JSON 값 검사

`serializer`와 `deserializer` 없이 `Date`나 `Map`이나 `NaN`처럼 JSON으로 표현할 수 없는 값을 설정하면 이제 에러가 발생해요. 함수를 포함한 객체도 마찬가지예요. 에러 메시지에는 문제가 된 값의 경로가 포함돼요. 마운트될 때는 저장소에 값이 있어도 `defaultValue`를 같은 방식으로 검사해요.

이런 값은 `serializer`와 `deserializer`를 함께 전달해 저장해 주세요. 하나만 전달하면 타입 에러가 발생하고 런타임에서는 무시돼요.

상태 타입은 `Serializable<T>`에서 `T`로 변경됐어요. 따라서 `defaultValue: null`을 전달한 `useStorageState<string | null>`의 상태 타입이 `string`에서 `string | null`로 변경돼요.

`refresh`는 이제 저장된 문자열이 변경되지 않았더라도 값을 다시 역직렬화해요. 0.4.2 미만에서는 현재 값을 저장소에 다시 기록해서 저장된 값이 없는 키에도 `defaultValue`가 저장됐지만 이제는 값을 읽기만 해요.

타입 인자에 `Date`처럼 JSON으로 표현할 수 없는 타입이나 다른 파일에서 선언한 타입이 포함되어 있으면 codemod가 `serializer`와 `deserializer`에 `JSON.stringify`와 `JSON.parse`를 전달해 v0의 동작을 유지해요. 타입 인자가 없는 호출과 `NaN`을 저장할 수 있는 호출은 직접 확인해 주세요.

### 구독 직후 콜백을 실행하는 `subscribeKeyboardHeight`

이제 구독 직후 콜백을 한 번 실행해요. v0과 같은 동작이 필요하면 `immediate: false`를 전달해 주세요. codemod는 `immediate`를 지정하지 않은 호출마다 `REP` 줄을 출력해요. 새 동작을 사용한다면 호출을 수정하지 않아도 돼요.

### 같은 값으로도 다시 실행하는 `useDebouncedCallback`과 `useThrottledCallback`

v0에서는 콜백에 마지막으로 전달한 값과 같은 값으로 다시 호출하면 콜백을 실행하지 않았어요. v1에서는 값이 같아도 콜백을 실행해요. `setQuery` 같은 상태 setter는 다시 실행돼도 상태가 변하지 않지만 로그를 남기거나 요청을 보내는 함수는 한 번 더 실행돼요. v0처럼 같은 값을 건너뛰어야 하면 그 함수 안에서 값을 직접 비교해 주세요.

### 이어지는 호출을 타이머 하나로 처리하는 스로틀과 디바운스 훅

0.3.0 미만에서는 호출이 이어질 때 콜백을 실행하는 시점이 v1과 달랐어요.

| 훅                                                           | 0.3.0 미만                | v1                                          |
| ------------------------------------------------------------ | ------------------------- | ------------------------------------------- |
| `trailing`만 사용하는 `useThrottle`과 `useThrottledCallback` | 호출이 멈춘 뒤 한 번      | 호출이 이어지는 동안 `throttleMs`마다 한 번 |
| `leading`을 사용하는 `useThrottledCallback`                  | 다른 값으로 호출할 때마다 | `throttleMs`마다 최대 한 번                 |
| `leading`을 사용하는 `useDebouncedCallback`                  | 다른 값으로 호출할 때마다 | 첫 호출에서 한 번, 호출이 멈춘 뒤 한 번     |

이제 `useDebouncedCallback`과 `useThrottledCallback`은 `debounceMs`, `throttleMs`, `leading`, `trailing` 중 하나가 변경될 때도 대기 중인 호출을 취소해요.

### 요소를 렌더링한 클릭을 무시하는 `useOutsideClickEffect`

0.4.2 미만에서는 팝업을 연 클릭으로 콜백까지 실행돼서 팝업이 바로 닫힐 수 있었어요. 이제는 요소가 나타난 뒤 지연 시간이 0인 `setTimeout`이 실행될 때까지 클릭을 무시해요. 테스트에서는 이 타이머를 기다린 뒤에 바깥을 클릭해 주세요.

삭제 버튼처럼 클릭하면 제거되는 내부 요소를 클릭해도 이제 바깥 클릭으로 처리하지 않아요.

### 상태가 변경된 뒤 `onChange`를 호출하는 `useControlledState`

0.3.1 미만에서는 `value`를 전달하지 않으면 setter를 호출할 때마다 그 안에서 `onChange`를 실행했어요. 이제는 상태가 변경된 뒤 최종 값으로 한 번만 실행해요. 최종 값이 그대로이거나 같은 업데이트에서 컴포넌트가 언마운트되면 실행하지 않아요.

`value`를 전달하지 않았다면 같은 이벤트에서 함수로 상태를 여러 번 변경한 결과도 이제 누적돼요. 예를 들어 `setCount(count => count + 1)`을 두 번 호출하면 전에는 1이 증가했지만 이제는 2가 증가해요.

### 변경 사항이 없으면 다시 렌더링하지 않는 `useMap`과 `useSet`

키에 이미 저장된 값을 다시 설정하거나 이미 있는 값을 추가해도 이제 다시 렌더링하지 않아요. 없는 키나 값을 제거할 때도 마찬가지예요. 저장한 객체를 직접 변경한 뒤 다시 설정하는 코드에서는 새 객체를 전달해 주세요.

0.4.2 미만에서는 `reset`이 처음 전달받은 초기값으로 되돌렸지만 이제는 최신 초기값을 사용해요.

### `Object.is`로 비교하는 `usePrevious`

기본 비교 방식이 `===`에서 `Object.is`로 변경됐어요. 이제 `NaN`으로 다시 렌더링해도 이전 값을 덮어쓰지 않아요. `0`과 `-0`은 서로 다른 값으로 판단해요.

### 옵션이 변경되면 직접 시작한 위치 추적을 다시 시작하는 `useGeolocation`

`startTracking()`으로 시작한 위치 추적은 이제 `enableHighAccuracy`나 `maximumAge`나 `timeout`이 변경되면 새 옵션으로 다시 시작돼요. `mountBehavior: 'watch'`는 이전부터 이렇게 동작했어요.

### 짧은 노출의 종료를 늦게 알리는 `useImpressionRef`와 `ImpressionArea`

0.3.0 미만에서는 요소가 보이기 시작한 뒤 `timeThresholdMs` 안에 화면에서 벗어나면 `onImpressionEnd`를 바로 호출했어요. 이제는 화면에서 벗어나고 `timeThresholdMs`가 지난 뒤에 호출해요. 그 전에 요소가 다시 보이면 종료도 새로운 시작도 알리지 않으므로 노출 로그가 줄어들 수 있어요.

### effect가 다시 실행되면 노출 시작을 다시 알리는 `useImpressionRef`와 `ImpressionArea`

`<Activity mode="hidden">` 내부처럼 상태는 유지된 채 effect만 정리됐다가 다시 실행될 수 있어요. 이때 cleanup 함수에서 노출 종료를 알렸다면 이제 요소가 다시 보일 때 `onImpressionStart`를 한 번 더 호출해요.

## deprecated된 이름

아래 이름은 v1에서도 동작하고 에디터에 deprecated 안내만 표시돼요. 인자도 그대로예요. `useThrottle`의 `edges` 옵션만 예외이며 이 옵션은 codemod가 변환해요. 적절한 시점에 새 이름으로 대체해 주세요.

| deprecated                 | 대체할 이름                                                          |
| -------------------------- | -------------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                    |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                            |
| `useDebounce`              | `useDebouncedCallback`<br>`useDebouncedState`<br>`useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`<br>`useThrottledState`<br>`useThrottledValue` |

`usePageVisibilityEffect`와 `useDebouncedCallback`과 `useThrottledCallback`은 콜백을 옵션 객체의 속성으로 받아요. 예를 들어 `useVisibilityEvent(callback, { immediate: true })`는 `usePageVisibilityEffect({ onChange: callback, immediate: true })`로 대체하고 `useDebounce(search, 300)`은 `useDebouncedCallback({ callback: search, debounceMs: 300 })`으로 대체해요.

전체 변경 사항은 [v1.0.0 로드맵](https://github.com/toss/react-simplikit/issues/533)과 [CHANGELOG](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md)에서 확인할 수 있어요.
