# usePageVisibilityEffect

`usePageVisibilityEffect` es un Hook de React que escucha los cambios en el estado de visibilidad del documento y ejecuta un callback.
En v0 este Hook se llamaba `useVisibilityEvent`. El nombre anterior sigue funcionando, pero está obsoleto.

## Interfaz

```ts
function usePageVisibilityEffect(options: object): void;
```

### Parámetros

<Interface
  required
  name="options"
  type="object"
  description="Configuración del Hook."
  :nested="[
    {
      name: 'options.onChange',
      type: '(visibilityState: \'visible\' | \'hidden\') => void',
      required: true,
      description:
        'Una función que el Hook llama cuando cambia el estado de visibilidad. Recibe como argumento el estado de visibilidad actual (\'visible\' o \'hidden\').',
    },
    {
      name: 'options.immediate',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'Si es true, el Hook ejecuta <code>onChange</code> inmediatamente al montar el componente, con el estado de visibilidad actual.',
    },
  ]"
/>

### Valor de retorno

Esta función no devuelve ningún valor.

## Ejemplo

```tsx
import { usePageVisibilityEffect } from 'react-simplikit';

function Component() {
  usePageVisibilityEffect({
    onChange: visibilityState => {
      console.log(`El estado del documento ahora es ${visibilityState}`);
    },
  });

  return <p>Consulta los cambios de visibilidad en la consola.</p>;
}
```
