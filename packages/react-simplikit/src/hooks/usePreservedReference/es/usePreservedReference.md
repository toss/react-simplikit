# usePreservedReference

`usePreservedReference` es un Hook de React que conserva la referencia anterior de un valor
mientras el nuevo valor se considere igual al anterior.

## Interfaz

```ts
function usePreservedReference<T extends NotNullishValue>(
  value: T,
  options?: Object
): T;
```

### Parámetros

<Interface
  required
  name="value"
  type="T"
  description="El valor cuya referencia quieres conservar. Devuelve una nueva referencia si la comparación indica que el valor del estado ha cambiado."
/>

<Interface
  name="options"
  type="Object"
  description="El objeto de opciones."
  :nested="[
    {
      name: 'options.equalityFn',
      type: '(a: T, b: T) => boolean',
      required: false,
      description:
        'Una función opcional para determinar si dos valores son iguales. De forma predeterminada, usa <code>JSON.stringify</code> para compararlos. <code>JSON.stringify</code> no detecta cambios en funciones, <code>Map</code> ni <code>Set</code>, así que pasa tu propia función para los valores que los contengan.',
    },
  ]"
/>

### Valor de retorno

<Interface
  name=""
  type="T"
  description="Devuelve la misma referencia si el valor se considera igual al anterior; de lo contrario, devuelve una nueva referencia."
/>

## Ejemplo

```tsx
import { usePreservedReference } from 'react-simplikit';
import { useState } from 'react';

function ExampleComponent() {
  const [state, setState] = useState({ key: 'value' });

  const preservedState = usePreservedReference(state);

  return <div>{preservedState.key}</div>;
}
```

```tsx
import { usePreservedReference } from 'react-simplikit';
import { useState } from 'react';

function ExampleComponent() {
  const [state, setState] = useState({ key: 'value' });

  const preservedState = usePreservedReference(state, {
    equalityFn: (a, b) => a.key === b.key,
  });

  return <div>{preservedState.key}</div>;
}
```
