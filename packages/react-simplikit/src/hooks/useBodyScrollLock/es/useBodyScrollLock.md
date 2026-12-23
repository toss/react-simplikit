# useBodyScrollLock

`useBodyScrollLock` es un Hook de React que bloquea el desplazamiento del body mientras el componente está montado.
Bloquea el desplazamiento automáticamente al montar el componente y lo desbloquea al desmontarlo.
Te resulta útil para componentes superpuestos, como modales y paneles deslizantes, que deben impedir el desplazamiento de la página que queda detrás.

## Interfaz

```ts
function useBodyScrollLock(options?: Object): void;
```

### Parámetros

<Interface
  name="options"
  type="Object"
  description="Opciones para el bloqueo del desplazamiento."
  :nested="[
    {
      name: 'options.enabled',
      type: 'boolean',
      required: false,
      defaultValue: 'true',
      description:
        'Indica si se bloquea el desplazamiento del body. Si pasa a <code>false</code>, el bloqueo se libera sin desmontar el componente.',
    },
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

### Componente superpuesto que sigue montado

```tsx
function Drawer({ isOpen }: { isOpen: boolean }) {
  useBodyScrollLock({ enabled: isOpen });
  return (
    <aside className={isOpen ? 'drawer open' : 'drawer'}>
      Contenido del panel
    </aside>
  );
}
```

### Evitar que la página se desplace al desaparecer la barra

```tsx
function Modal() {
  useBodyScrollLock({ reserveScrollbarGap: true });
  return <div className="modal">Modal content</div>;
}
```

### Modales anidados

```tsx
// Cada componente superpuesto aplica su propio bloqueo; al cerrar el diálogo, el body sigue bloqueado mientras el modal esté abierto
function Modal() {
  useBodyScrollLock();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="modal">
      <button onClick={() => setConfirming(true)}>Delete</button>
      {confirming && <ConfirmDialog onClose={() => setConfirming(false)} />}
    </div>
  );
}

function ConfirmDialog({ onClose }: { onClose: () => void }) {
  useBodyScrollLock();
  return <button onClick={onClose}>Cancel</button>;
}
```

## Notas

- **Seguridad en SSR**: El bloqueo se aplica dentro de `useEffect`, que solo se ejecuta en el cliente, por lo que el Hook es seguro durante el renderizado en el servidor.
- **Limpieza automática**: El bloqueo se libera cuando el componente se desmonta.
- **Varios modales**: Cuando varios componentes que usan el Hook mantienen el bloqueo a la vez, el `body` sigue bloqueado hasta que se libere el último bloqueo. Solo el Hook cuenta sus bloqueos, así que llamar directamente a `disableBodyScrollLock` desbloquea el `body` de todos modos.
- **Espacio de la barra de desplazamiento**: Con `reserveScrollbarGap`, el `padding-right` del `body` aumenta el ancho de la barra mientras está bloqueado y vuelve a su valor en línea anterior al desbloquear. No se añade nada si el espacio de la barra se conserva durante el bloqueo, por ejemplo con `scrollbar-gutter: stable`. Si tu página ya añade padding al `body` por la barra, deja la opción desactivada para no reservar el espacio dos veces. No mueve los elementos con `position: fixed`.
- **Cómo funciona el bloqueo**: `enableBodyScrollLock` fija el `body` en su lugar (`position: fixed` con `overflow: hidden`) y guarda la posición de desplazamiento en un atributo de datos; `disableBodyScrollLock` devuelve al `body` los estilos en línea que tenía antes del bloqueo, salvo los que otro código cambió mientras estaba bloqueado, y vuelve de inmediato a la posición guardada, aunque el elemento raíz (`html`) use `scroll-behavior: smooth`.
