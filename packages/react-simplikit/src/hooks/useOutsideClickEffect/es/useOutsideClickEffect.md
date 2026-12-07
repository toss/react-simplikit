# useOutsideClickEffect

`useOutsideClickEffect` es un Hook de React que ejecuta un callback cuando ocurre un evento de clic fuera de los contenedores especificados.
Es útil para cerrar modales, menús desplegables, descripciones emergentes y otros componentes de la interfaz cuando haces clic fuera de ellos.
Para que varios elementos cuenten como interiores sin guardar cada uno de ellos en el estado, usa [`useOutsideClickRef`](/es/hooks/useOutsideClickRef), que devuelve una única ref que conectas a todos ellos.

## Interfaz

```ts
function useOutsideClickEffect(
  container: HTMLElement | (HTMLElement | null)[] | null,
  options: Object
): void;
```

### Parámetros

<Interface
  required
  name="container"
  type="HTMLElement | (HTMLElement | null)[] | null"
  description="Un único elemento HTML, un arreglo de elementos HTML o valores <code>null</code>, o <code>null</code>. Los valores <code>null</code> del arreglo se ignoran. Si no queda ningún elemento HTML, <code>onOutsideClick</code> no se ejecuta."
/>

<Interface
  required
  name="options"
  type="Object"
  description="El objeto de opciones."
  :nested="[
    {
      name: 'options.onOutsideClick',
      type: '() => void',
      required: true,
      description:
        'Una función que se ejecuta cuando haces clic fuera de los contenedores especificados.',
    },
  ]"
/>

### Valor de retorno

Esta función no devuelve ningún valor.

## Ejemplo

```tsx
import { useOutsideClickEffect } from 'react-simplikit';
import { useState } from 'react';

function Example() {
  const [wrapperEl, setWrapperEl] = useState<HTMLDivElement | null>(null);

  useOutsideClickEffect(wrapperEl, {
    onOutsideClick: () => {
      console.log('¡Clic fuera del contenedor!');
    },
  });

  return <div ref={setWrapperEl}>Contenido</div>;
}
```
