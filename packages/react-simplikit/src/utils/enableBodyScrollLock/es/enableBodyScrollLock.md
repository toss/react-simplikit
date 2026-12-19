# enableBodyScrollLock

`enableBodyScrollLock` es una función de utilidad que bloquea el desplazamiento del elemento body.
Impide que el elemento body se desplace al aplicarle un posicionamiento fijo.
Resulta útil cuando abres modales, paneles laterales u otros componentes superpuestos.

Puedes llamarla de forma segura en un entorno de SSR (no realiza ninguna operación en el servidor).
Las llamadas adicionales no tienen ningún efecto hasta que desbloqueas el desplazamiento.

## Interfaz

```ts
function enableBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
```

### Parámetros

<Interface
  name="options"
  type="EnableBodyScrollLockOptions"
  description="Opciones del bloqueo."
  :nested="[
    {
      name: 'options.reserveScrollbarGap',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'Mantiene el ancho de la barra de desplazamiento como <code>padding-right</code> del body mientras está bloqueado, para que la página no se desplace hacia un lado cuando la barra desaparece.',
    },
  ]"
/>

### Valor de retorno

Esta función no devuelve ningún valor.

## Ejemplo

```tsx
// Cuando abres el modal
enableBodyScrollLock();

// Cuando cierras el modal
disableBodyScrollLock();
```

### Evitar que la página se desplace al desaparecer la barra

```tsx
enableBodyScrollLock({ reserveScrollbarGap: true });
```

## Notas

- **Espacio de la barra de desplazamiento**: Con `reserveScrollbarGap`, el `padding-right` del `body` aumenta el ancho de la barra mientras está bloqueado y vuelve a su valor en línea anterior al desbloquear. No se añade nada si el espacio de la barra se conserva durante el bloqueo, por ejemplo con `scrollbar-gutter: stable`. Si tu página ya añade padding al `body` por la barra, deja la opción desactivada para no reservar el espacio dos veces. No mueve los elementos con `position: fixed`.
