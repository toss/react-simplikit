---
description: Hooks, componentes y utilidades que te ayudan a escribir código de React a la manera de React.
---

# Introducción a react-simplikit

`react-simplikit` es una biblioteca de Hooks, componentes y utilidades basada en una sola idea: **escribir código de React a la manera de React**.

Sigue los patrones que React ya tiene en lugar de introducir otros nuevos. La biblioteca se encarga del código que de otro modo repetirías, como configurar y limpiar temporizadores y detectores de eventos, así que en tus componentes solo queda código de React normal.

## Comparar el código

Este ejemplo busca en una lista de libros. El campo se actualiza de inmediato y la lista se actualiza cuando dejas de escribir durante 300 milisegundos. La primera pestaña usa solo React y la segunda usa `react-simplikit`.

Para ver cómo funciona, renderiza `<BookSearch />` y escribe `React`. En un framework con Server Components, coloca el ejemplo en un Client Component (`'use client'`).

::: code-group

```tsx [without-react-simplikit.tsx]
import { useEffect, useState } from 'react';

const books = ['React Handbook', 'TypeScript Guide', 'CSS Patterns'];

function BookSearch() {
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState(query);

  useEffect(
    function debounceSearchQuery() {
      const timeoutId = setTimeout(() => setSearchQuery(query), 300);
      return () => clearTimeout(timeoutId);
    },
    [query]
  );

  const results = books.filter(book =>
    book.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div>
      <label>
        Search books
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      <p role="status">{results.length} results</p>
      <ul>
        {results.map(book => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </div>
  );
}
```

```tsx [with-react-simplikit.tsx]
import { useState } from 'react';
import { useDebouncedValue } from 'react-simplikit';

const books = ['React Handbook', 'TypeScript Guide', 'CSS Patterns'];

function BookSearch() {
  const [query, setQuery] = useState('');
  const searchQuery = useDebouncedValue(query, { debounceMs: 300 });

  const results = books.filter(book =>
    book.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div>
      <label>
        Search books
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      <p role="status">{results.length} results</p>
      <ul>
        {results.map(book => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </div>
  );
}
```

:::

[`useDebouncedValue`](/es/hooks/useDebouncedValue) declara `searchQuery` como una versión con retraso de `query`, y el estado del campo sigue en `useState`. El Hook gestiona el temporizador y cancela la actualización pendiente cuando el componente se desmonta.

## Principios de diseño {#design-principles}

Todas las API de `react-simplikit` siguen estos cuatro principios.

### Mantenerse cerca de React

Las API usan las formas que ya conocen quienes desarrollan con React. Un Hook que gestiona estado devuelve una tupla, como `useState`, y un Hook que recibe un callback y sus dependencias los recibe en el mismo orden que `useEffect`.

La biblioteca tampoco interfiere en el ciclo de vida de React. Se apoya en el comportamiento propio de React y no ofrece Hooks como `useMount` o `useLifecycles`.

### Mantener las implementaciones pequeñas y explícitas

Cada API hace una sola cosa y no contiene lógica oculta. Puedes cambiar o ampliar su comportamiento con opciones. Por ejemplo, `useIntersectionObserver` solo detecta la intersección, y tú proporcionas el callback y el umbral.

### Funcionar de forma fiable en cualquier entorno

- **Pruebas**: Todas las funciones y ramas se prueban, y la cobertura de pruebas se mantiene en el 100%.
- **Renderizado en el servidor**: Las API se pueden renderizar en el servidor de forma segura y están diseñadas para evitar desajustes de hidratación.
- **Navegadores y dispositivos**: iOS Safari y Android Chrome informan de forma distinta sobre el viewport visual y el teclado en pantalla, y puede faltar una API como `window.visualViewport`. Los Hooks que leen el estado del navegador tienen en cuenta estas diferencias, recurren a una alternativa segura cuando falta una API y se verifican en dispositivos reales.
- **Tipos**: Los parámetros, las opciones y los valores de retorno están completamente tipados. El código de las implementaciones no usa `any`, salvo en los parámetros de una función que pasas tú, como en `usePreservedCallback`.

### Depender solo de React

`react-simplikit` no tiene más dependencias que su peer dependency de React. También es compatible con tree shaking, así que tu bundle incluye solo lo que importas.

## Próximos pasos

- [Instalación](/es/installation): Agrega `react-simplikit` a tu proyecto.
- [Casos de uso comunes](/es/use-cases): Encuentra una API a partir del problema que necesitas resolver.
- [Referencia de API](/es/reference): Explora todos los Hooks, componentes y utilidades.
- [Contribuir](/es/contributing): Consulta cómo se aplican al código los principios de diseño.

El código fuente está en [GitHub](https://github.com/toss/react-simplikit).
