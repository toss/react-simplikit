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
        'Indica si el espacio que deja la barra de desplazamiento al desaparecer se rellena con <code>padding-right</code> en el body, para que la página no se desplace hacia un lado. Los elementos con <code>position: fixed</code> o <code>position: absolute</code> aún pueden desplazarse hacia un lado.',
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
- **Varios modales**: Cuando varios componentes que usan el Hook mantienen el bloqueo a la vez, el `body` sigue bloqueado hasta que se libere el último bloqueo. Solo el Hook cuenta sus bloqueos, así que llamar directamente a `disableBodyScrollLock` desbloquea el `body` de todos modos. Solo se aplica el `reserveScrollbarGap` del componente que bloquea primero, así que pasa el mismo valor a los modales que se superponen.
- **Cómo funciona el bloqueo**: `enableBodyScrollLock` fija el `body` en su lugar (`position: fixed` con `overflow: hidden`) y guarda la posición de desplazamiento en un atributo de datos; `disableBodyScrollLock` devuelve al `body` los estilos en línea que tenía antes del bloqueo, salvo los que otro código cambió mientras estaba bloqueado, y vuelve de inmediato a la posición guardada, aunque el elemento raíz (`html`) use `scroll-behavior: smooth`.
