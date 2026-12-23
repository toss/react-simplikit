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
        'Indica si el espacio que deja la barra de desplazamiento al desaparecer se rellena con <code>padding-right</code> en el body, para que la página no se desplace hacia un lado. Los elementos con <code>position: fixed</code> o <code>position: absolute</code> aún pueden desplazarse hacia un lado.',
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
