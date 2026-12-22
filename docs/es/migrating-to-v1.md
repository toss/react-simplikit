---
description: Actualizar react-simplikit de v0 a v1
---

# Migrar a v1

v1 hace que las interfaces de los Hooks sean predecibles. La mayoría de estos cambios son mecánicos, así que un codemod los reescribe por ti.

## 1. Ejecutar el codemod

El codemod necesita Node.js 22 o posterior, y se detiene cuando `git status` muestra algún cambio, incluidos los archivos sin seguimiento, así que primero haz commit de tus cambios o ejecuta `git stash -u`. Si el proyecto todavía importa `@react-simplikit/mobile`, ejecuta `npx @react-simplikit/codemods@latest mobile-to-root .`, sigue los pasos que muestra y haz commit del resultado.

Ahora ejecuta `v0-to-v1` desde la raíz de tu proyecto:

```sh
npx @react-simplikit/codemods@latest v0-to-v1 .
```

Si actualizas desde una versión anterior a la 0.4.1, indícala, por ejemplo con `--from 0.0.42`. Esas versiones ejecutaban algunos callbacks más veces y el codemod solo mantiene esas ejecuciones si conoce la versión.

Añade `--dry --print` para ver los cambios sin escribir archivos. El codemod solo modifica las llamadas importadas desde `react-simplikit`.

El código que el codemod no puede reescribir con seguridad, como las opciones con claves renombradas pasadas en una variable, se queda como está y aparece en una línea `REP` con su archivo y su número de línea. Corrígelo a mano. Algunas formas, como un Hook tomado de una importación de espacio de nombres con `const { useTimeout } = simplikit`, se omiten sin aviso, y el [README del codemod](https://github.com/toss/react-simplikit/tree/main/packages/codemods#v0-to-v1) las enumera. Ejecuta el codemod una sola vez sobre código de v0, porque puede reescribir código que ya pasaste a v1 a mano.

A continuación, actualiza. v1 requiere React 18 o 19:

```sh
npm install react-simplikit@1
```

Después ejecuta tu formateador, tu verificador de tipos y tus pruebas. En TypeScript, el verificador de tipos señala la mayoría de las llamadas que quedaron con la forma de v0.

## 2. Qué reescribe el codemod

El codemod reescribe automáticamente el código v0 de la tabla siguiente al código v1.

| Cambio                                                                                                | v0                                                                       | v1                                                                                     |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `useBooleanState` devuelve `[value, actions]`                                                         | `const [open, setTrue, setFalse, toggle] = useBooleanState()`            | `const [open, { setTrue, setFalse, toggle }] = useBooleanState()`                      |
| `useStorageState` devuelve `[value, actions]`                                                         | `const [token, setToken, refresh] = useStorageState('token')`            | `const [token, { setValue: setToken, refresh }] = useStorageState('token')`            |
| `useCounter` devuelve `[value, actions]`                                                              | `const { count, increment } = useCounter(0)`                             | `const [count, { increment }] = useCounter(0)`                                         |
| `useInterval` recibe un solo objeto de opciones                                                       | `useInterval(poll, 1000)`                                                | `useInterval({ onTick: poll, delayMs: 1000 })`                                         |
|                                                                                                       | `useInterval(poll, { delay: 1000, immediate: true })`                    | `useInterval({ onTick: poll, delayMs: 1000, immediate: true })`                        |
| `useTimeout` recibe un solo objeto de opciones                                                        | `useTimeout(close, 3000)`                                                | `useTimeout({ onTimeout: close, delayMs: 3000 })`                                      |
| `useLongPress`, `useIntersectionObserver` y `usePreservedCallback` reciben un solo objeto de opciones | `useLongPress(open, { delay: 500 })`                                     | `useLongPress({ onLongPress: open, delayMs: 500 })`                                    |
|                                                                                                       | `useIntersectionObserver(onIntersect)`                                   | `useIntersectionObserver({ onIntersect })`                                             |
|                                                                                                       | `usePreservedCallback(submit)`                                           | `usePreservedCallback({ callback: submit })`                                           |
| Los argumentos que siguen a un valor, o a un callback y sus deps, pasan a un objeto de opciones       | `useInputState('', trim)`                                                | `useInputState('', { transformValue: trim })`                                          |
|                                                                                                       | `usePrevious(user, isSameUser)`                                          | `usePrevious(user, { equalityFn: isSameUser })`                                        |
|                                                                                                       | `usePreservedReference(filters, isSame)`                                 | `usePreservedReference(filters, { equalityFn: isSame })`                               |
|                                                                                                       | `useOutsideClickEffect(element, close)`                                  | `useOutsideClickEffect(element, { onOutsideClick: close })`                            |
|                                                                                                       | `useDebouncedValue(query, 300)`                                          | `useDebouncedValue(query, { debounceMs: 300 })`                                        |
|                                                                                                       | `useThrottledValue(scrollY, 100)`                                        | `useThrottledValue(scrollY, { throttleMs: 100 })`                                      |
|                                                                                                       | `useConditionalEffect(effect, deps, isChanged)`                          | `useConditionalEffect(effect, deps, { condition: isChanged })`                         |
| Las opciones de tiempo terminan en `Ms`                                                               | `useDebouncedCallback({ onChange: search, timeThreshold: 300 })`         | `useDebouncedCallback({ callback: search, debounceMs: 300 })`                          |
|                                                                                                       | `useImpressionRef({ onImpressionStart, timeThreshold: 1000 })`           | `useImpressionRef({ onImpressionStart, timeThresholdMs: 1000 })`                       |
|                                                                                                       | `<ImpressionArea timeThreshold={1000}>`                                  | `<ImpressionArea timeThresholdMs={1000}>`                                              |
|                                                                                                       | `useAvoidKeyboard({ transitionDuration: 300 })`                          | `useAvoidKeyboard({ transitionDurationMs: 300 })`                                      |
| `useDebouncedCallback` y `useThrottledCallback` reciben `callback` en lugar de `onChange`             | `useThrottledCallback({ onChange: save, timeThreshold: 500 })`           | `useThrottledCallback({ callback: save, throttleMs: 500 })`                            |
| `useDebouncedCallback` y `useThrottledCallback` reciben el tipo de la función que envuelven           | `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })` | `useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })` |
| `edges` pasa a ser `leading` y `trailing` en los Hooks de throttle                                    | `useThrottle(fn, 100, { edges: ['leading'] })`                           | `useThrottle(fn, 100, { leading: true, trailing: false })`                             |
| Las opciones de `useDoubleClick` cambian de nombre                                                    | `useDoubleClick({ click: select, doubleClick: open, delay: 300 })`       | `useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 })`               |

Las versiones antiguas de v0 volvían a ejecutar algunos callbacks en renderizados posteriores y v1 no lo hace. Cuando `--from` indica una de esas versiones, el codemod añade código que mantiene el comportamiento de v0 donde esa diferencia puede importar. Si no necesitas esas ejecuciones adicionales, quita ese código y deja solo la llamada de v1.

| Llamada                                                                           | Versiones de v0     | Cuándo ejecutaba v0 el callback                              | Cuándo lo ejecuta v1                                  | Qué hace el codemod                                          |
| --------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------ |
| `useInterval` con `immediate` y `enabled`                                         | anteriores a 0.0.51 | cada vez que `enabled` se activaba                           | la primera vez que `enabled` se activa                | pasa el valor de `enabled` también a `immediate`             |
| `useIntersectionObserver` con un objeto de opciones creado durante el renderizado | anteriores a 0.3.0  | después de cada renderizado mientras el elemento era visible | cuando cambia la visibilidad o el valor de una opción | devuelve una ref nueva en cada renderizado con `.bind(null)` |
| `useVisibilityEvent` con `immediate`                                              | anteriores a 0.4.1  | cada vez que cambiaba el callback                            | una vez al montar                                     | mueve la ejecución inmediata a un `useEffect`                |

Una llamada se queda como está cuando volver a ejecutar el callback no cambia nada, por ejemplo si este nunca cambia o solo actualiza su propio estado. Las llamadas que el codemod no puede reescribir así aparecen en una línea `REP`.

## 3. Qué revisar a mano

Con estos cambios el código sigue igual pero se comporta de otra forma, así que ningún codemod puede hacerlos por ti.

### Los Hooks del navegador empiezan con un valor fijo

`useScrollDirection`, `useVisualViewport`, `useNetworkStatus`, `usePageVisibility` y `useSafeAreaInset` devuelven en el primer renderizado del cliente el mismo valor que en el servidor, y el valor del navegador llega después del montaje. El código que leía el valor del navegador en el primer renderizado ahora recibe el valor de la tabla.

| Hook                 | Primer renderizado                                |
| -------------------- | ------------------------------------------------- |
| `useScrollDirection` | `position: 0`                                     |
| `useVisualViewport`  | `viewport: null`                                  |
| `useNetworkStatus`   | `{}`                                              |
| `usePageVisibility`  | `{ isVisible: true, visibilityState: 'visible' }` |
| `useSafeAreaInset`   | `{ top: 0, bottom: 0, left: 0, right: 0 }`        |

### `useStorageState` valida los valores JSON

Sin `serializer` ni `deserializer`, asignar un valor que JSON no puede representar, como un `Date`, un `Map`, `NaN` o un objeto que contiene una función, ahora lanza un error con su ruta. `defaultValue` se valida de la misma forma al montar, incluso cuando el almacenamiento ya tiene un valor. Guarda esos valores pasando `serializer` y `deserializer` juntos: los dos deben pasarse a la vez, y si pasas solo uno, es un error de tipos y en tiempo de ejecución se ignora. El tipo del estado ahora es `T` en lugar de `Serializable<T>`, así que, con `defaultValue: null`, el estado de `useStorageState<string | null>` tiene el tipo `string | null` donde antes tenía `string`. `refresh` ahora vuelve a deserializar el valor aunque la cadena guardada no haya cambiado.

En TypeScript, el codemod pasa `JSON.stringify` y `JSON.parse`, que es lo que usaba v0, cuando el argumento de tipo contiene un tipo como `Date` o un tipo declarado en otro archivo. Revisa a mano las llamadas sin argumento de tipo y los números que puedan ser `NaN`.

### `subscribeKeyboardHeight` ejecuta el callback de inmediato

Ahora el callback se ejecuta una vez justo después de suscribirte. Pasa `immediate: false` para mantener el comportamiento de v0. El codemod muestra una línea `REP` por cada llamada que no define `immediate`; deja la llamada como está si quieres el nuevo comportamiento.

### `useDebouncedCallback` y `useThrottledCallback` ejecutan también los valores repetidos

Ya no omiten una llamada que repite el último valor que reenviaron. Un setter de estado como `setQuery` termina en el mismo estado, pero una función con efectos secundarios, como enviar un log o una petición, ahora se vuelve a ejecutar con el mismo valor. Si dependías de esa omisión, compara el valor dentro de esa función.

### `usePrevious` compara con `Object.is`

La comparación predeterminada de `usePrevious` ahora es `Object.is` en lugar de `===`. Volver a renderizar `NaN` ya no sobrescribe el valor anterior, y un cambio entre `0` y `-0` ahora cuenta como cambio.

### `useGeolocation` reinicia un seguimiento manual cuando cambian las opciones

Un seguimiento iniciado con `startTracking()` ahora se reinicia cuando cambian `enableHighAccuracy`, `maximumAge` o `timeout`, como ya hacía `mountBehavior: 'watch'`.

### `useImpressionRef` e `ImpressionArea` avisan de un nuevo inicio cuando los efectos se vuelven a ejecutar

Cuando los efectos se limpian y se vuelven a ejecutar sin perder el estado, como dentro de `<Activity mode="hidden">`, si durante la limpieza se avisó del fin, `onImpressionStart` ahora vuelve a llamarse en cuanto el elemento se ve de nuevo.

## Nombres obsoletos

Estos nombres siguen funcionando en v1 y solo muestran un aviso de obsolescencia en tu editor. Sus argumentos no cambian, salvo la opción `edges` de `useThrottle`, que cambia, y el codemod hace ese cambio por ti. Cámbialos cuando te venga bien.

| Obsoleto                   | Usa en su lugar                                                      |
| -------------------------- | -------------------------------------------------------------------- |
| `useCallbackOncePerRender` | `useCallbackOnce`                                                    |
| `useVisibilityEvent`       | `usePageVisibilityEffect`                                            |
| `useDebounce`              | `useDebouncedCallback`<br>`useDebouncedState`<br>`useDebouncedValue` |
| `useThrottle`              | `useThrottledCallback`<br>`useThrottledState`<br>`useThrottledValue` |

`usePageVisibilityEffect`, `useDebouncedCallback` y `useThrottledCallback` reciben el callback en un objeto de opciones. Por ejemplo, `useVisibilityEvent(callback, { immediate: true })` pasa a ser `usePageVisibilityEffect({ onChange: callback, immediate: true })` y `useDebounce(search, 300)` pasa a ser `useDebouncedCallback({ callback: search, debounceMs: 300 })`.

La lista completa de cambios está en la [hoja de ruta de v1.0.0](https://github.com/toss/react-simplikit/issues/533) y en el [registro de cambios](https://github.com/toss/react-simplikit/blob/main/packages/react-simplikit/CHANGELOG.md).
