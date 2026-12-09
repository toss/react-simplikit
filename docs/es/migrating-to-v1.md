---
description: Actualizar react-simplikit de v0 a v1
---

# Migrar a v1

v1 hace que las interfaces de los Hooks sean predecibles: las opciones de tiempo llevan su unidad en el nombre, todo lo que no sea un valor o un callback con sus deps va en un objeto de opciones, y los Hooks de estado devuelven `[value, actions]`. La mayoría de estos cambios son mecánicos, así que un codemod los reescribe por ti.

## 1. Ejecutar el codemod

Primero haz commit o stash de tus cambios y luego ejecútalo desde la raíz de tu proyecto:

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

Añade `--dry --print` para ver los cambios sin escribir archivos. El codemod solo modifica las llamadas importadas desde `react-simplikit`, y ejecutarlo dos veces no cambia nada.

Si el proyecto todavía importa `@react-simplikit/mobile`, ejecuta primero `npx @react-simplikit/codemods@latest mobile-to-root .`.

El código que el codemod no puede reescribir con seguridad, como las opciones con claves renombradas pasadas en una variable, se queda como está y aparece en una línea `REP` con su archivo y su número de línea. Corrígelo a mano y luego actualiza. v1 es compatible con React 18 y 19:

```sh
npm install react-simplikit@^1
```

## 2. Qué reescribe el codemod

| Cambio                                                                                                | v0                                                                      | v1                                                                          |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `useBooleanState` devuelve `[value, actions]`                                                         | `const [open, setTrue, setFalse, toggle] = useBooleanState()`           | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`           |
| `useStorageState` devuelve `[value, actions]`                                                         | `const [token, setToken, refresh] = useStorageState('token')`           | `const [token, { setValue: setToken, refresh }] = useStorageState('token')` |
| `useCounter` devuelve `[value, actions]`                                                              | `const { count, increment } = useCounter(0)`                            | `const [count, { increment }] = useCounter(0)`                              |
| `useInterval` recibe un solo objeto de opciones                                                       | `useInterval(poll, 1000)`                                               | `useInterval({ onTick: poll, delayMs: 1000 })`                              |
| `useTimeout` recibe un solo objeto de opciones                                                        | `useTimeout(close, 3000)`                                               | `useTimeout({ onTimeout: close, delayMs: 3000 })`                           |
| `useLongPress`, `useIntersectionObserver` y `usePreservedCallback` reciben un solo objeto de opciones | `useLongPress(open, { delay: 500 })`                                    | `useLongPress({ onLongPress: open, delayMs: 500 })`                         |
|                                                                                                       | `useIntersectionObserver(onIntersect, { threshold })`                   | `useIntersectionObserver({ onIntersect, threshold })`                       |
|                                                                                                       | `usePreservedCallback(submit)`                                          | `usePreservedCallback({ callback: submit })`                                |
| Los argumentos que siguen a un valor, o a un callback y sus deps, pasan a un objeto de opciones       | `useInputState('', trim)`                                               | `useInputState('', { transformValue: trim })`                               |
|                                                                                                       | `usePrevious(user, isSameUser)`                                         | `usePrevious(user, { equalityFn: isSameUser })`                             |
|                                                                                                       | `usePreservedReference(filters, isSame)`                                | `usePreservedReference(filters, { equalityFn: isSame })`                    |
|                                                                                                       | `useOutsideClickEffect(element, close)`                                 | `useOutsideClickEffect(element, { onOutsideClick: close })`                 |
|                                                                                                       | `useDebouncedValue(query, 300)`                                         | `useDebouncedValue(query, { debounceMs: 300 })`                             |
|                                                                                                       | `useThrottledValue(scrollY, 100)`                                       | `useThrottledValue(scrollY, { throttleMs: 100 })`                           |
|                                                                                                       | `useConditionalEffect(effect, deps, isChanged)`                         | `useConditionalEffect(effect, deps, { condition: isChanged })`              |
| Las opciones de tiempo terminan en `Ms`                                                               | `useDebouncedCallback({ timeThreshold: 300 })`                          | `useDebouncedCallback({ debounceMs: 300 })`                                 |
|                                                                                                       | `useThrottledCallback({ timeThreshold: 300 })`                          | `useThrottledCallback({ throttleMs: 300 })`                                 |
|                                                                                                       | `useImpressionRef({ timeThreshold })`, `<ImpressionArea timeThreshold>` | `useImpressionRef({ timeThresholdMs })`, `<ImpressionArea timeThresholdMs>` |
|                                                                                                       | `useAvoidKeyboard({ transitionDuration })`                              | `useAvoidKeyboard({ transitionDurationMs })`                                |
| `useDebouncedCallback` y `useThrottledCallback` reciben `callback` en lugar de `onChange`             | `useDebouncedCallback({ onChange: search })`                            | `useDebouncedCallback({ callback: search })`                                |
| `useDebouncedCallback` y `useThrottledCallback` reciben el tipo de la función que envuelven           | `useDebouncedCallback<string>({ onChange: search })`                    | `useDebouncedCallback<(value: string) => void>({ callback: search })`       |
| `edges` pasa a ser `leading` y `trailing` en los Hooks de throttle                                    | `useThrottle(fn, 100, { edges: ['leading'] })`                          | `useThrottle(fn, 100, { leading: true, trailing: false })`                  |
| Las opciones de `useDoubleClick` cambian de nombre                                                    | `useDoubleClick({ click, doubleClick, delay })`                         | `useDoubleClick({ onClick, onDoubleClick, delayMs })`                       |

## 3. Qué revisar a mano

Con estos cambios el código sigue igual pero se comporta de otra forma, así que ningún codemod puede hacerlos por ti.

### Los Hooks del navegador empiezan con un valor fijo

`useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility` y `useSafeAreaInset` devuelven en el primer renderizado del cliente el mismo valor que en el servidor, y el valor del navegador llega después del montaje. Esto corrige un desajuste de hidratación, pero el código que leía el valor del navegador en el primer renderizado ahora recibe el valor de la tabla.

| Hook                 | Primer renderizado                                |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState` valida los valores JSON

Sin `serializer` ni `deserializer`, asignar un valor que JSON no puede representar, como un `Date`, un `Map`, una función o `NaN`, ahora lanza un error con su ruta en lugar de guardar un valor alterado. Guarda esos valores pasando `serializer` y `deserializer` juntos. Además, `refresh` ahora solo vuelve a leer el almacenamiento y ya no escribe en él.

### `subscribeKeyboardHeight` ejecuta el callback de inmediato

Ahora el callback se ejecuta una vez justo después de suscribirte. Pasa `immediate: false` para mantener el comportamiento de v0.

### `useDebouncedCallback` y `useThrottledCallback` ejecutan también los valores repetidos

Ya no omiten una llamada que repite el último valor que reenviaron. Un setter de estado como `setQuery` termina en el mismo estado, pero una función con efectos secundarios, como enviar un log o una petición, ahora se vuelve a ejecutar con el mismo valor. Si dependías de esa omisión, compara el valor dentro de esa función.

### `usePrevious` compara con `Object.is`

La comparación predeterminada de `usePrevious` ahora es `Object.is` en lugar de `===`. Volver a renderizar `NaN` ya no sobrescribe el valor anterior, y un cambio entre `0` y `-0` ahora cuenta como cambio.

### `useGeolocation` reinicia un seguimiento manual cuando cambian las opciones

Un seguimiento iniciado con `startTracking()` ahora se reinicia cuando cambian `enableHighAccuracy`, `maximumAge` o `timeout`, como ya hacía `mountBehavior: 'watch'`. Antes conservaba las opciones con las que empezó hasta que lo detenías y lo volvías a iniciar.

### `useImpressionRef` e `ImpressionArea` avisan de un nuevo inicio cuando los efectos se vuelven a ejecutar

Cuando los efectos se limpian y se vuelven a ejecutar sin perder el estado, como dentro de `<Activity mode="hidden">`, `onImpressionStart` ahora vuelve a llamarse en cuanto el elemento se ve de nuevo. Antes, tras avisar del fin durante la limpieza, ese inicio se perdía.

## Nombres obsoletos

Estos nombres siguen funcionando en v1 y solo muestran un aviso de obsolescencia en tu editor. Cámbialos cuando te venga bien.

| Obsoleto                   | Usa en su lugar                                                  |
| -------------------------- | ---------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                        |
| `useDebounce`              | `useDebouncedCallback`, `useDebouncedState`, `useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`, `useThrottledState`, `useThrottledValue` |

Aun así, la opción `edges` de `useThrottle` cambia como indica la tabla del paso 2, y el codemod hace ese cambio por ti.

`usePageVisibilityEffect` recibe el callback como `onChange` dentro de su objeto de opciones, así que `useVisibilityEvent(callback, { immediate: true })` pasa a ser `usePageVisibilityEffect({ onChange: callback, immediate: true })`.

La lista completa de cambios está en la [hoja de ruta de v1.0.0](https://github.com/toss/react-simplikit/issues/533) y en el [registro de cambios](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md).
