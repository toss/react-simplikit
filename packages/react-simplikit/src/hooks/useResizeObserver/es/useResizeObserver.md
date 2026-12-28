# useResizeObserver

`useResizeObserver` es un Hook de React que detecta los cambios de tamaño de un elemento específico del DOM.
Usa la API `ResizeObserver` para ejecutar un callback cada vez que cambia el tamaño del elemento.
El navegador también informa del tamaño una vez al iniciar la observación, por lo que el callback se ejecuta justo después de asignar el elemento.

## Interfaz

```ts
function useResizeObserver<Element extends HTMLElement>(
  options: Object
): (element: Element | null) => void;
```

### Parámetros

<Interface
  required
  name="options"
  type="Object"
  description="El objeto de opciones."
  :nested="[
    {
      name: 'options.onResize',
      type: '(entry: ResizeObserverEntry) => void',
      required: true,
      description:
        'Un callback que se ejecuta cuando cambia el tamaño del elemento. Puedes leer <code>entry.contentRect</code>, <code>entry.borderBoxSize</code> o <code>entry.contentBoxSize</code> para obtener el nuevo tamaño.',
    },
    {
      name: 'options.box',
      type: '\'content-box\' | \'border-box\' | \'device-pixel-content-box\'',
      required: false,
      description:
        'El modelo de caja cuyos cambios de tamaño se observan. Si se omite, el navegador usa <code>\'content-box\'</code>. Si el navegador no admite el valor indicado, el elemento se observa con <code>\'content-box\'</code> en su lugar.',
    },
  ]"
/>

### Valor de retorno

<Interface
  name=""
  type="(element: Element | null) => void"
  description="Una función para establecer el elemento. Asigna esta función al atributo <code>ref</code> para que <code>onResize</code> se ejecute cada vez que cambie el tamaño del elemento."
/>

## Ejemplo

```tsx
import { useState } from 'react';
import { useResizeObserver } from 'react-simplikit';

function Component() {
  const [width, setWidth] = useState(0);
  const ref = useResizeObserver<HTMLDivElement>({
    onResize: entry => {
      setWidth(entry.contentRect.width);
    },
  });

  return <div ref={ref}>Ancho: {width}px</div>;
}
```
