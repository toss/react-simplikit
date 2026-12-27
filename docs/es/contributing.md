# Contribuir a react-simplikit

Cualquiera puede contribuir a `react-simplikit`. Esta guía explica qué acepta la biblioteca, qué reglas sigue el código y cómo se publica un cambio.

## Alcance {#scope}

`react-simplikit` acepta dos tipos de implementaciones.

- Hooks, componentes y utilidades que funcionan en todos los entornos de React, incluidos los navegadores, el renderizado en el servidor y React Native
- Hooks y utilidades que resuelven problemas propios de los navegadores y la web móvil, como el teclado en pantalla, los márgenes del área segura y el viewport visual

No acepta implementaciones que interfieran en el ciclo de vida de React ni que dependan de otra biblioteca. Los [principios de diseño](./intro.md#design-principles) explican el motivo.

## Pasos {#steps}

1. Crea los archivos con el [comando de scaffolding](#scaffolding).
2. Escribe la implementación según las [reglas de implementación](#implementation-rules) y expórtala desde `packages/react-simplikit/src/index.ts`.
3. Escribe [pruebas](#tests) que mantengan la cobertura en el 100%.
4. Escribe el [JSDoc](#jsdoc) y genera a partir de él la documentación en inglés.
5. Agrega un [changeset](#changeset) si el cambio afecta a un paquete publicado.
6. Abre un PR.

Para corregir una guía o una traducción, edita la página y abre un PR. Las páginas de la API en inglés se generan automáticamente, así que en ese caso modifica el [JSDoc](#jsdoc).

## Scaffolding {#scaffolding}

El comando de scaffolding crea los archivos básicos de una implementación.

```bash
yarn run scaffold <name> --type <type>
```

- `name`: El nombre de la implementación.
- `type`: `component`, `hook` o `util`. Puedes abreviar la opción como `--t c`, `--t h` o `--t u`.

Por ejemplo, `yarn run scaffold useButton --type hook` crea `useButton.ts`, `useButton.spec.ts` e `index.ts` en `packages/react-simplikit/src/hooks/useButton`.

## Reglas de implementación {#implementation-rules}

Estas reglas aplican los [principios de diseño](./intro.md#design-principles) al código.

### Argumentos {#arguments}

Los valores y los callbacks con dependencias son posicionales, igual que en los Hooks propios de React. Todo lo demás va en un objeto de opciones, de modo que se puede agregar una opción nueva sin causar un cambio incompatible.

| Qué recibe el Hook             | Forma                                                         | Ejemplo                                               |
| ------------------------------ | ------------------------------------------------------------- | ----------------------------------------------------- |
| Un valor                       | El valor y después un objeto de opciones                      | `useDebouncedValue(query, { debounceMs: 300 })`       |
| Solo un callback               | Un único objeto de opciones                                   | `useInterval({ onTick, delayMs: 1000 })`              |
| Un callback y sus dependencias | El callback, las dependencias y después un objeto de opciones | `useConditionalEffect(effect, [page], { condition })` |

### Valores de retorno {#return-values}

| Qué devuelve el Hook                                                   | Forma              | Ejemplo             |
| ---------------------------------------------------------------------- | ------------------ | ------------------- |
| Un solo valor                                                          | El propio valor    | `useDebouncedValue` |
| Estado y una acción                                                    | `[state, action]`  | `useToggle`         |
| Estado y dos o más acciones                                            | `[state, actions]` | `useBooleanState`   |
| Cualquier otro resultado, o uno al que se le puedan agregar más campos | Un objeto          | `useKeyboardHeight` |

Cuando haya dos o más acciones, agrúpalas en un objeto, como en `const [open, { setTrue, setFalse }] = useBooleanState(false)`.

### React y TypeScript {#react-and-typescript}

- Usa solo exportaciones con nombre.
- Deja que TypeScript infiera los tipos siempre que pueda y no uses `any`. Para los parámetros de una función que pasa quien llama a la API, usa `CallerTypedArgs` de `src/_internal/types.ts`.
- Pasa una función con nombre a `useEffect` y devuelve una función de limpieza cuando el efecto se suscriba a un evento o inicie un temporizador.

### Renderizado en el servidor {#server-rendering}

El servidor no tiene `window` y, si el primer renderizado del cliente difiere del HTML del servidor, se produce un desajuste de hidratación. Devuelve un valor fijo hasta que termine la hidratación, de una de estas dos maneras.

- Si puedes leer el valor actual de forma síncrona y suscribirte a sus cambios, usa `useSyncExternalStore` y devuelve el valor fijo desde la instantánea del servidor. `useMediaQuery` funciona así.
- En los demás casos, parte del valor fijo y actualízalo en un efecto. `useVisualViewport` funciona así.

```ts
const [state, setState] = useState(FIXED_INITIAL_VALUE);

useEffect(function syncBrowserState() {
  setState(readBrowserApi());
}, []);
```

### Navegadores y web móvil {#browsers-and-mobile-web}

- Aplica throttling a los eventos que se disparan con frecuencia, como `scroll` y `resize`, y omite la actualización cuando el valor no haya cambiado.
- Usa `startTransition` para las actualizaciones que no sean urgentes.
- Registra un detector de eventos pasivo cuando el manejador nunca llame a `preventDefault`.
- Ten en cuenta las diferencias entre plataformas en lugar de admitir solo una. Por ejemplo, cuando se abre el teclado en pantalla, iOS Safari puede desplazar el viewport visual además de reducirlo, mientras que Android Chrome, de forma predeterminada, solo lo reduce.
- Prueba también en dispositivos reales con iOS Safari y Android Chrome, porque jsdom no puede reproducir el viewport visual ni el teclado en pantalla.

## Pruebas {#tests}

Todas las implementaciones necesitan pruebas, y la cobertura debe mantenerse en el 100%. Cubre todas las ramas, todos los retornos anticipados y la función de limpieza de cada efecto.

```bash
yarn test:coverage
```

Los Hooks y los componentes también necesitan una prueba que los renderice en el servidor. `renderHookSSR.serverOnly` y `renderSSR.serverOnly` renderizan en un entorno sin `window` ni `document`, así que la prueba falla si se lee una API del navegador durante el renderizado.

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

En el caso de los componentes, `await renderSSR(() => <Component />)` genera el HTML y después lo hidrata, y la prueba falla si falla la hidratación. Ambos pasos se ejecutan en un entorno con `window`, así que la prueba no detecta un desajuste causado por comprobar si existe `window`.

## JSDoc {#jsdoc}

La documentación de la API en inglés se genera a partir del [JSDoc](https://jsdoc.app/), así que no tienes que escribirla por separado. Escribe el JSDoc en inglés, ejecuta el siguiente comando e incluye el resultado en un commit de tu PR.

```bash
yarn docs:gen <name>
```

Las traducciones se mantienen por separado. Una página sin traducción se muestra en inglés con un aviso.

::: warning
La CI puede fallar si el JSDoc no sigue las reglas siguientes.
:::

| Etiqueta       | Cuándo usarla                                  | Formato                                                                                                               |
| -------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `@description` | Siempre                                        | Qué hace la implementación                                                                                            |
| `@example`     | Siempre                                        | Código que muestra cómo usarla                                                                                        |
| `@param`       | Cuando hay parámetros                          | `@param {<tipo>} <nombre> - <descripción>`<br>Si es opcional, escribe el nombre entre corchetes, como en `[<nombre>]` |
| `@returns`     | Cuando hay un valor de retorno                 | `@returns {<tipo>} <descripción>`                                                                                     |
| `@deprecated`  | Cuando la API está obsoleta                    | El reemplazo y cómo pasar a él                                                                                        |
| `@no-docs`     | Cuando la API no tiene página de documentación | Solo la etiqueta                                                                                                      |

### Parámetros de tipo objeto {#object-parameters}

Escribe una etiqueta `@param` para el objeto y otra para cada una de sus propiedades. Para agregar una lista debajo de una descripción, empieza cada elemento con `--` en lugar de `-`.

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

### Valores de retorno de tipo objeto y tupla {#object-and-tuple-return-values}

Describe cada miembro en su propia línea. Para describir los campos de un miembro, empieza cada línea con `:`.

```ts
/**
 * @returns {[Object, () => void]} A tuple containing:
 * - obj `Object` - An object containing:
 *   : label `string` - The label of the input.
 *   : value `string` - The value of the input.
 * - onChange `() => void` - A function to update the value.
 */
```

### API obsoletas {#deprecated-apis}

Enlaza a la página del reemplazo. La API obsoleta conserva su página, donde el texto de `@deprecated` aparece como un aviso.

```ts
/**
 * @deprecated Use [`useNew`](https://react-simplikit.slash.page/hooks/useNew) instead.
 */
```

Si la API no necesita una página propia, como un nombre antiguo que se conserva tras un cambio de nombre, agrega también `@no-docs`.

```ts
/**
 * @no-docs
 * @deprecated Use `useNew` instead.
 */
```

## Changeset {#changeset}

Un changeset registra el cambio de versión y la entrada del changelog que corresponden a un cambio. Crea uno cuando tu cambio afecte a un paquete publicado e incluye el archivo generado en un commit de tu PR.

```bash
yarn changeset
```

Elige el tipo de cambio y escribe un breve resumen.

- `patch`: Correcciones de errores y cambios pequeños
- `minor`: Funcionalidades nuevas que mantienen la compatibilidad con versiones anteriores
- `major`: Cambios incompatibles

Si no sabes qué tipo elegir, pregunta a los mantenedores del proyecto.

## Publicación {#release}

Las publicaciones están automatizadas.

1. Cuando un PR con un changeset se fusiona en `main`, se crea un PR que actualiza la versión.
2. Cuando se fusiona ese PR, la nueva versión se publica en npm.

Puedes ver el resultado en [GitHub Actions](https://github.com/toss/react-simplikit/actions).
