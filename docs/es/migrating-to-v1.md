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

Sin `--from`, el codemod lee la versión instalada de `react-simplikit` y hace que tus callbacks se sigan ejecutando en los mismos momentos que con esa versión. Indica tú mismo la versión desde la que actualizas, por ejemplo con `--from 0.0.42`, en estos casos:

- Ejecutaste `mobile-to-root`. Puede subir `react-simplikit` a `^0.2.0`, así que indica la versión que usabas antes de ejecutarlo.
- El codemod se detiene porque no encuentra ninguna versión instalada o porque encuentra v1. En un proyecto con Yarn PnP, `npx` no puede encontrar la versión instalada.

Si se detiene porque encuentra más de una versión, ejecútalo por separado en cada espacio de trabajo.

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

Las versiones anteriores a la 0.4.1 ejecutan los siguientes callbacks más veces que v1. El codemod añade código que mantiene los momentos de ejecución de la versión desde la que actualizas. Si no necesitas mantener los momentos de ejecución de v0, usa `--from 0.4.1`.

| Callback                                                                          | Versiones de v0     | Cuándo lo ejecuta v0                                        | Cuándo lo ejecuta v1                                  |
| --------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| La ejecución de `immediate` en `useInterval` con `enabled`                        | anteriores a 0.0.51 | cada vez que `enabled` se activa                            | solo la primera vez que `enabled` se activa           |
| `useIntersectionObserver` con un objeto de opciones creado durante el renderizado | anteriores a 0.3.0  | después de cada renderizado mientras el elemento es visible | cuando cambia la visibilidad o el valor de una opción |
| La ejecución de `immediate` en `useVisibilityEvent`                               | anteriores a 0.4.1  | cada vez que cambia el callback                             | una vez al montar                                     |

El codemod no añade código a una llamada a `useIntersectionObserver` o `useVisibilityEvent` si volver a ejecutar el callback no cambia nada. Las llamadas a las que no puede añadirlo aparecen en una línea `REP`.

## 3. Qué revisar a mano

Con estos cambios el código sigue igual pero se comporta de otra forma, así que ningún codemod puede hacerlos por ti. Los cambios que indican una versión de v0 solo se aplican si actualizas desde una versión anterior a esa.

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

Sin `serializer` ni `deserializer`, asignar un valor que JSON no puede representar, como un `Date`, un `Map`, `NaN` o un objeto que contiene una función, ahora lanza un error con su ruta. `defaultValue` se valida de la misma forma al montar, incluso cuando el almacenamiento ya tiene un valor. Guarda esos valores pasando `serializer` y `deserializer` juntos: los dos deben pasarse a la vez, y si pasas solo uno, es un error de tipos y en tiempo de ejecución se ignora. El tipo del estado ahora es `T` en lugar de `Serializable<T>`, así que, con `defaultValue: null`, el estado de `useStorageState<string | null>` tiene el tipo `string | null` donde antes tenía `string`. `refresh` ahora vuelve a deserializar el valor aunque la cadena guardada no haya cambiado. Antes de la 0.4.2, también volvía a escribir el valor actual en el almacenamiento, por lo que `defaultValue` quedaba guardado en una clave que no tenía ningún valor. Ahora solo lee.

Cuando el argumento de tipo contiene un tipo que JSON no puede representar, como `Date`, o un tipo declarado en otro archivo, el codemod mantiene el comportamiento de v0 pasando `JSON.stringify` y `JSON.parse` como `serializer` y `deserializer`. Revisa a mano las llamadas sin argumento de tipo y las que puedan guardar `NaN`.

### `subscribeKeyboardHeight` ejecuta el callback de inmediato

Ahora el callback se ejecuta una vez justo después de suscribirte. Pasa `immediate: false` para mantener el comportamiento de v0. El codemod muestra una línea `REP` por cada llamada que no define `immediate`; deja la llamada como está si quieres el nuevo comportamiento.

### `useDebouncedCallback` y `useThrottledCallback` ejecutan el callback también con valores repetidos

Ya no omiten una llamada que repite el último valor que transmitieron al callback. Un setter de estado como `setQuery` termina en el mismo estado, pero una función con efectos secundarios, como enviar un log o una petición, ahora se vuelve a ejecutar con el mismo valor. Si dependías de esa omisión, compara el valor dentro de esa función.

### Los Hooks de throttle y debounce usan un solo temporizador para las llamadas seguidas

Antes de la 0.3.0, estos Hooks ejecutaban el callback en momentos distintos a los de v1 cuando las llamadas continuaban.

| Hook                                                       | Antes de 0.3.0                        | v1                                                         |
| ---------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------- |
| `useThrottle` y `useThrottledCallback` solo con `trailing` | una vez, cuando cesan las llamadas    | una vez cada `throttleMs` mientras continúan las llamadas  |
| `useThrottledCallback` con `leading`                       | en cada llamada con un valor distinto | como máximo una vez cada `throttleMs`                      |
| `useDebouncedCallback` con `leading`                       | en cada llamada con un valor distinto | en la primera llamada y otra vez cuando cesan las llamadas |

`useDebouncedCallback` y `useThrottledCallback` ahora también cancelan una llamada pendiente cuando cambian `debounceMs`, `throttleMs`, `leading` o `trailing`.

### `useOutsideClickEffect` ignora el clic que renderiza el elemento

Antes de la 0.4.2, el clic que abría un popup también podía ejecutar el callback y cerrar el popup de inmediato. Ahora los clics se ignoran hasta que se ejecuta un `setTimeout` de 0 después de que aparece el elemento, así que en las pruebas espera a ese temporizador antes de hacer clic fuera.

Un clic en un elemento interior que se elimina a sí mismo, como un botón de borrar, tampoco cuenta ya como un clic exterior.

### `useControlledState` llama a `onChange` después de la actualización

Antes de la 0.3.1, sin `value`, `onChange` se ejecutaba dentro de cada llamada al setter. Ahora se ejecuta una sola vez después de que el estado se actualiza, con el valor final. No se ejecuta si ese valor no ha cambiado o si el componente se desmonta en la misma actualización. Sin `value`, si pasas una función al setter varias veces en el mismo evento, las actualizaciones ahora también se acumulan, así que llamar dos veces a `setCount(count => count + 1)` suma 2 en lugar de 1.

### `useMap` y `useSet` omiten las actualizaciones que no cambian nada

Asignar a una clave el valor que ya tiene, añadir un valor que el conjunto ya contiene o eliminar uno que no existe ya no provoca un nuevo renderizado. Si mutas un objeto guardado y vuelves a asignarlo, pasa un objeto nuevo. Antes de la 0.4.2, `reset` volvía al primer valor inicial. Ahora usa el más reciente.

### `usePrevious` compara con `Object.is`

La comparación predeterminada de `usePrevious` ahora es `Object.is` en lugar de `===`. Volver a renderizar `NaN` ya no sobrescribe el valor anterior, y un cambio entre `0` y `-0` ahora cuenta como cambio.

### `useGeolocation` reinicia un seguimiento manual cuando cambian las opciones

Un seguimiento iniciado con `startTracking()` ahora se reinicia cuando cambian `enableHighAccuracy`, `maximumAge` o `timeout`, como ya hacía `mountBehavior: 'watch'`.

### `useImpressionRef` e `ImpressionArea` retrasan el aviso del fin de una impresión breve

Antes de la 0.3.0, si un elemento dejaba de verse antes de que pasara `timeThresholdMs` desde que apareció, `onImpressionEnd` se llamaba de inmediato. Ahora se llama cuando pasa `timeThresholdMs` desde que el elemento deja de verse. Si el elemento vuelve a verse antes, no se avisa ni del fin ni de un nuevo inicio, así que los registros de impresiones pueden contener menos eventos.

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
