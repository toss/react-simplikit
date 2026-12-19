# useBodyScrollLock

`useBodyScrollLock` es un Hook de React que bloquea el desplazamiento del body mientras el componente está montado.
Bloquea el desplazamiento automáticamente al montar el componente y lo desbloquea al desmontarlo.
Te resulta útil para componentes superpuestos, como modales y paneles deslizantes, que deben impedir el desplazamiento de la página que queda detrás.

## Interfaz

```ts
function useBodyScrollLock(options?: EnableBodyScrollLockOptions): void;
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

### Uso básico

```tsx
function Modal() {
  useBodyScrollLock();
  return <div className="modal">Contenido del modal</div>;
}
```

### Evitar que la página se desplace al desaparecer la barra

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
  return <div className="modal">Modal content</div>;
}
```

### Varios modales: patrón de bloqueo único

```tsx
// Bloquea una sola vez en el componente padre en lugar de en cada modal superpuesto
function BodyScrollLock() {
  useBodyScrollLock();
  return null;
}

function App() {
  const hasModal = showModal1 || showModal2;

  return (
    <>
      {hasModal && <BodyScrollLock />}
      {showModal1 && <Modal1 />}
      {showModal2 && <Modal2 />}
    </>
  );
}
```

## Notas

- **Seguridad en SSR**: El bloqueo se aplica dentro de `useEffect`, que solo se ejecuta en el cliente, por lo que el Hook es seguro durante el renderizado en el servidor.
- **Limpieza automática**: El bloqueo se libera cuando el componente se desmonta.
- **Varios modales**: Cuando varios modales se superponen, bloquea una sola vez en el componente padre en lugar de en cada modal para evitar conflictos y mantener un comportamiento coherente.
- **Espacio de la barra de desplazamiento**: Con `reserveScrollbarGap`, el `padding-right` del `body` aumenta el ancho de la barra mientras está bloqueado y vuelve a su valor en línea anterior al desbloquear. Si tu página ya añade padding al `body` por la barra, deja la opción desactivada para no reservar el espacio dos veces. No mueve los elementos con `position: fixed`.
- **Cómo funciona el bloqueo**: `enableBodyScrollLock` fija el `body` en su lugar (`position: fixed` con `overflow: hidden`) y guarda la posición de desplazamiento en un atributo de datos; `disableBodyScrollLock` devuelve al `body` los estilos en línea que tenía antes del bloqueo, salvo los que otro código cambió mientras estaba bloqueado, y vuelve de inmediato a la posición guardada, aunque el elemento raíz (`html`) use `scroll-behavior: smooth`.
