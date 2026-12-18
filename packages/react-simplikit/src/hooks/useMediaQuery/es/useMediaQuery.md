# useMediaQuery

`useMediaQuery` es un Hook de React que indica si el documento coincide con una media query de CSS.
Solo vuelve a renderizar cuando cambia el resultado, por lo que cuesta menos que comparar el tamaño de la ventana en cada evento `resize`.
Úsalo cuando el resultado decida qué se renderiza o se ejecuta, como un componente distinto según el tamaño de la pantalla,
una interacción solo para dispositivos táctiles o una animación que respeta `prefers-reduced-motion`. Si solo cambian los estilos, es preferible usar CSS.

## Interfaz

```ts
function useMediaQuery(query: string, options?: UseMediaQueryOptions): boolean;
```

### Parámetros

<Interface
  required
  name="query"
  type="string"
  description="La media query que se comprueba, como <code>'(max-width: 768px)'</code>."
/>

<Interface
  name="options"
  type="UseMediaQueryOptions"
  description="Opciones del Hook."
  :nested="[
    {
      name: 'options.defaultValue',
      type: 'boolean',
      required: false,
      defaultValue: 'false',
      description:
        'El valor que se devuelve cuando la consulta no se puede evaluar: durante el renderizado en el servidor, durante la hidratación y en entornos sin <code>window.matchMedia</code>.',
    },
  ]"
/>

### Valor de retorno

<Interface
  name=""
  type="boolean"
  description="<code>true</code> si el documento coincide actualmente con la media query; <code>false</code> en caso contrario."
/>

## Ejemplo

### Renderizar un componente distinto según el tamaño de la pantalla

```tsx
import { useMediaQuery } from 'react-simplikit';

function Menu() {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return isMobile ? <BottomSheetMenu /> : <DropdownMenu />;
}
```

### Respetar la preferencia de movimiento reducido

```tsx
import { useMediaQuery } from 'react-simplikit';

function Confetti() {
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
    { defaultValue: true }
  );

  if (prefersReducedMotion) {
    return null;
  }

  return <ConfettiAnimation />;
}
```

## Notas

- **Seguridad en SSR**: Tanto el renderizado en el servidor como el de la hidratación devuelven `defaultValue`, por lo que el marcado siempre coincide. El Hook cambia al valor real justo después de la hidratación.
- **Sin parpadeo en montajes posteriores**: Un componente que se monta después de la hidratación, o en una aplicación que solo se ejecuta en el cliente, devuelve el valor real desde su primer renderizado.
