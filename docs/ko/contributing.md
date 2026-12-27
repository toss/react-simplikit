# 기여하기

`react-simplikit`에는 누구나 기여할 수 있어요. 이 문서에서는 기여할 수 있는 구현체의 범위, 코드가 따르는 규칙, 변경 사항의 배포 과정을 설명해요.

## 기여 범위 {#scope}

다음 두 종류의 구현체를 기여할 수 있어요.

- 브라우저, 서버 렌더링, React Native 등 모든 React 환경에서 동작하는 훅, 컴포넌트, 유틸리티
- 온스크린 키보드, Safe Area Inset, 비주얼 뷰포트처럼 브라우저와 모바일 웹에서 생기는 문제를 해결하는 훅과 유틸리티

React의 생명주기에 간섭하거나 다른 라이브러리에 의존하는 구현체는 기여 범위에 포함되지 않아요. 이유는 [설계 원칙](./intro.md#design-principles)에서 확인할 수 있어요.

## 기여 순서 {#steps}

1. [스캐폴딩 명령어](#scaffolding)로 파일을 생성해요.
2. [구현 규칙](#implementation-rules)에 맞게 구현체를 작성하고 `packages/react-simplikit/src/index.ts`에서 내보내요.
3. 커버리지 100%를 유지하도록 [테스트](#tests)를 작성해요.
4. [JSDoc](#jsdoc)을 작성하고 영어 문서를 생성해요.
5. 배포되는 패키지에 영향을 주는 변경이면 [changeset](#changeset)을 추가해요.
6. PR을 생성해요.

가이드나 번역을 수정할 때는 해당 페이지를 수정해 PR을 생성해 주세요. 영어 API 페이지는 자동으로 생성되므로 [JSDoc](#jsdoc)을 수정해 주세요.

## 스캐폴딩 {#scaffolding}

다음 명령어로 구현체에 필요한 기본 파일을 생성할 수 있어요.

```bash
yarn run scaffold <name> --type <type>
```

- `name`: 구현체의 이름이에요.
- `type`: `component`, `hook`, `util` 중 하나예요. `--t c`, `--t h`, `--t u`로 줄여서 사용할 수 있어요.

예를 들어 `yarn run scaffold useButton --type hook`을 실행하면 `packages/react-simplikit/src/hooks/useButton`에 `useButton.ts`, `useButton.spec.ts`, `index.ts`가 생성돼요.

## 구현 규칙 {#implementation-rules}

[설계 원칙](./intro.md#design-principles)을 코드에 적용하는 규칙이에요.

### 인자 {#arguments}

값은 위치 인자로 받아요. 콜백과 의존성을 함께 받을 때도 React 훅처럼 위치 인자로 받아요. 나머지는 옵션 객체로 받아서 옵션을 추가해도 breaking change가 생기지 않게 해요.

| 훅이 받는 것  | 형태                         | 예시                                                  |
| ------------- | ---------------------------- | ----------------------------------------------------- |
| 값            | 값, 옵션 객체 순서           | `useDebouncedValue(query, { debounceMs: 300 })`       |
| 콜백만        | 옵션 객체 하나               | `useInterval({ onTick, delayMs: 1000 })`              |
| 콜백과 의존성 | 콜백, 의존성, 옵션 객체 순서 | `useConditionalEffect(effect, [page], { condition })` |

### 반환값 {#return-values}

| 훅이 반환하는 것                             | 형태               | 예시                |
| -------------------------------------------- | ------------------ | ------------------- |
| 값 하나                                      | 값 그대로          | `useDebouncedValue` |
| 상태와 액션 1개                              | `[state, action]`  | `useToggle`         |
| 상태와 액션 2개 이상                         | `[state, actions]` | `useBooleanState`   |
| 그 밖의 결과 또는 필드가 추가될 수 있는 결과 | 객체               | `useKeyboardHeight` |

액션이 2개 이상이면 `const [open, { setTrue, setFalse }] = useBooleanState(false)`처럼 객체 하나에 담아요.

### React와 TypeScript {#react-and-typescript}

- named export만 사용해요.
- 타입은 되도록 TypeScript가 추론하게 하고 `any`는 사용하지 않아요. 사용자가 전달하는 함수의 파라미터 타입에는 `src/_internal/types.ts`의 `CallerTypedArgs`를 사용해요.
- `useEffect`에는 이름 있는 함수를 전달해요. 이벤트를 구독하거나 타이머를 시작하면 cleanup 함수를 반환해요.

### 서버 렌더링 {#server-rendering}

서버에는 `window`가 없어요. 클라이언트의 첫 렌더링 결과가 서버의 HTML과 다르면 하이드레이션 불일치가 발생해요. 하이드레이션이 끝날 때까지 고정된 값을 반환하도록 다음 두 방법 중 하나로 구현해 주세요.

- 현재 값을 동기적으로 읽고 변경을 구독할 수 있으면 `useSyncExternalStore`를 사용하고 서버 스냅샷에서 고정된 값을 반환해요. `useMediaQuery`가 이 방법을 사용해요.
- 그 외에는 고정된 값으로 시작하고 effect에서 갱신해요. `useVisualViewport`가 이 방법을 사용해요.

```ts
const [state, setState] = useState(FIXED_INITIAL_VALUE);

useEffect(function syncBrowserState() {
  setState(readBrowserApi());
}, []);
```

### 브라우저와 모바일 웹 {#browsers-and-mobile-web}

- `scroll`이나 `resize`처럼 자주 발생하는 이벤트는 스로틀하고 값이 그대로면 갱신하지 않아요.
- 급하지 않은 갱신에는 `startTransition`을 사용해요.
- 핸들러가 `preventDefault`를 호출하지 않으면 패시브 이벤트 리스너로 등록해요.
- 한 플랫폼에만 맞추지 않고 플랫폼 간 차이를 처리해요. 예를 들어 온스크린 키보드가 열리면 iOS Safari에서는 비주얼 뷰포트가 작아지면서 위치도 바뀔 수 있지만 Android Chrome에서는 기본적으로 크기만 작아져요.
- jsdom은 비주얼 뷰포트와 온스크린 키보드를 재현할 수 없어요. 실제 기기의 iOS Safari와 Android Chrome에서도 확인해 주세요.

## 테스트 {#tests}

모든 구현체에 테스트를 작성하고 커버리지를 100%로 유지해야 해요. 모든 분기와 조기 반환, effect의 cleanup 함수까지 테스트해 주세요.

```bash
yarn test:coverage
```

훅과 컴포넌트에는 서버에서 렌더링하는 테스트도 필요해요. `renderHookSSR.serverOnly`와 `renderSSR.serverOnly`는 `window`와 `document`가 없는 환경에서 렌더링해요. 그래서 렌더링 중에 브라우저 API를 읽으면 테스트가 실패해요.

```tsx
it('is safe on server side rendering', () => {
  const result = renderHookSSR.serverOnly(() => useToggle(true));
  const [isOn] = result.current;

  expect(isOn).toBe(true);
});

it('is safe on server side rendering', () => {
  renderSSR.serverOnly(() => <Component>Test Content</Component>);

  expect(screen.getByText('Test Content')).toBeInTheDocument();
});
```

`await renderSSR(() => <Component />)`는 컴포넌트를 HTML로 렌더링한 뒤 하이드레이션해요. 하이드레이션에 실패하면 테스트도 실패해요. 두 과정 모두 `window`가 있는 환경에서 실행되므로 `window` 유무를 확인하는 코드 때문에 생기는 불일치는 발견하지 못해요.

## JSDoc {#jsdoc}

영어 API 문서는 [JSDoc](https://jsdoc.app/)에서 생성하므로 따로 작성하지 않아도 돼요. JSDoc을 영어로 작성하고 다음 명령어를 실행한 뒤 생성된 문서를 PR에 함께 커밋해 주세요.

```bash
yarn docs:gen <name>
```

번역은 따로 관리해요. 번역이 없는 페이지는 안내 문구와 함께 영어로 표시돼요.

::: warning
JSDoc이 다음 규칙을 따르지 않으면 CI가 실패할 수 있어요.
:::

| 태그           | 사용하는 경우               | 형식                                                                                |
| -------------- | --------------------------- | ----------------------------------------------------------------------------------- |
| `@description` | 항상                        | 구현체의 역할                                                                       |
| `@example`     | 항상                        | 사용 방법을 보여 주는 코드                                                          |
| `@param`       | 파라미터가 있을 때          | `@param {<타입>} <이름> - <설명>`<br>선택 파라미터는 `[<이름>]`처럼 대괄호로 감싸기 |
| `@returns`     | 반환값이 있을 때            | `@returns {<타입>} <설명>`                                                          |
| `@deprecated`  | API가 deprecated 상태일 때  | 대체 API와 전환 방법                                                                |
| `@no-docs`     | API에 문서 페이지가 없을 때 | 태그만 작성                                                                         |

### 객체 파라미터 {#object-parameters}

객체와 각 속성에 모두 `@param` 태그를 작성해요. 설명 아래에 목록을 추가하려면 각 항목을 `-` 대신 `--`로 시작해요.

```ts
/**
 * @param {string} name - Name of the user.
 * @param {Object} [paymentMethod] - Payment information of the user.
 * @param {string} paymentMethod.type - Payment method.
 * @param {string} [paymentMethod.number] - Card or account number.
 *   -- Card or account number without `-`.
 *   -- If the number is a card number, it should be 15 or 16 digits.
 */
```

### 객체와 튜플 반환값 {#object-and-tuple-return-values}

각 멤버를 한 줄씩 설명해요. 멤버의 필드를 설명하려면 줄을 `:`로 시작해요.

```ts
/**
 * @returns {[Object, () => void]} A tuple containing:
 * - obj `Object` - An object containing:
 *   : label `string` - The label of the input.
 *   : value `string` - The value of the input.
 * - onChange `() => void` - A function to update the value.
 */
```

### deprecated된 API {#deprecated-apis}

대체 API의 문서 링크를 추가해요. 기존 문서 페이지는 유지되고 `@deprecated`에 작성한 내용이 경고로 표시돼요.

```ts
/**
 * @deprecated Use [`useNew`](https://react-simplikit.slash.page/hooks/useNew) instead.
 */
```

이름을 변경한 뒤 남겨 둔 이전 이름처럼 문서 페이지가 필요 없는 API에는 `@no-docs`도 추가해요.

```ts
/**
 * @no-docs
 * @deprecated Use `useNew` instead.
 */
```

## Changeset {#changeset}

Changeset은 변경 사항의 버전 유형과 changelog에 들어갈 내용을 기록하는 파일이에요. 배포되는 패키지에 영향을 주는 변경이면 다음 명령어로 생성해 PR에 함께 커밋해 주세요.

```bash
yarn changeset
```

변경 유형을 선택하고 간단한 설명을 작성해요.

- `patch`: 버그 수정과 작은 변경
- `minor`: 하위 호환성을 유지하는 새로운 기능
- `major`: breaking change

어떤 유형을 선택해야 할지 모르겠다면 메인테이너에게 문의해 주세요.

## 배포 {#release}

배포는 자동으로 진행돼요.

1. Changeset을 포함한 PR이 `main`에 병합되면 버전을 업데이트하는 PR이 생성돼요.
2. 이 PR이 병합되면 새 버전이 npm에 배포돼요.

결과는 [GitHub Actions](https://github.com/toss/react-simplikit/actions)에서 확인할 수 있어요.
