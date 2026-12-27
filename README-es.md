![react-simplikit](./public/images/og.png)

# react-simplikit &middot; [![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/toss/react-simplikit/blob/main/LICENSE) [![codecov](https://codecov.io/gh/toss/react-simplikit/graph/badge.svg?token=RHVOZ3J3TU)](https://codecov.io/gh/toss/react-simplikit) [![Discord Badge](https://discord.com/api/guilds/1281071127052943361/widget.png?style=shield)](https://discord.gg/vGXbVjP2nY)

[English](./README.md) | [한국어](./README-ko_kr.md) | [日本語](./README-ja_jp.md) | [简体中文](./README-zh_hans.md) | Español

Hooks, componentes y utilidades que te ayudan a escribir código de React a la manera de React.

## Paquetes

| Paquete                                          | Descripción                                                                                                                   | Versión                                                                                                                       |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [react-simplikit](./packages/react-simplikit)    | Hooks, componentes y utilidades de React: estado y lógica, eventos del navegador y web móvil (teclado, área segura, viewport) | [![npm](https://img.shields.io/npm/v/react-simplikit.svg)](https://www.npmjs.com/package/react-simplikit)                     |
| [@react-simplikit/codemods](./packages/codemods) | Codemods que reescriben una base de código para actualizar `react-simplikit`                                                  | [![npm](https://img.shields.io/npm/v/@react-simplikit/codemods.svg)](https://www.npmjs.com/package/@react-simplikit/codemods) |

## Características

- **Cerca de React** - Sigue los patrones propios de React y no interfiere en su ciclo de vida
- **Implementación pequeña y explícita** - Cada API hace una sola cosa, sin lógica oculta
- **Fiable en cualquier entorno** - 100% de cobertura de pruebas, segura para SSR y completamente tipada
- **Sin más dependencias que React** - React es la única peer dependency, y la biblioteca es compatible con tree shaking

Los [principios de diseño](https://react-simplikit.slash.page/es/intro.html#design-principles) explican cada uno de estos puntos.

## Instalación

```bash
npm install react-simplikit
```

## Inicio rápido

Usa `useDebouncedCallback` para llamar a tu función de búsqueda cuando el usuario deje de escribir durante 300 ms. En este ejemplo, `searchAPI` es la función de búsqueda que proporciona tu aplicación.

```tsx
import { useState } from 'react';
import { useDebouncedCallback } from 'react-simplikit';

function SearchInput() {
  const [query, setQuery] = useState('');

  const debouncedSearch = useDebouncedCallback({
    callback: (value: string) => {
      // Llamada real a la API
      searchAPI(value);
    },
    debounceMs: 300,
  });

  return (
    <input
      value={query}
      onChange={e => {
        setQuery(e.target.value);
        debouncedSearch(e.target.value);
      }}
      placeholder="Escribe un término de búsqueda"
    />
  );
}
```

Las llamadas pendientes se cancelan automáticamente cuando el componente se desmonta.

### Mantener un elemento fijo por encima del teclado en pantalla

Aplica el estilo que devuelve `useAvoidKeyboard` para mover un campo de entrada fijo por encima del teclado en pantalla cuando se abre.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();

  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, ...style }}>
      <input type="text" placeholder="Escribe un mensaje..." />
    </div>
  );
}
```

## Integración con IA

Ayuda a tu asistente de programación con IA a encontrar Hooks, componentes y utilidades existentes, y a consultar las reglas de importación y SSR con la skill de agente incluida.

```bash
npx skills add toss/react-simplikit --skill react-simplikit
```

Consulta la [guía de integración con IA](https://react-simplikit.slash.page/es/ai-integration.html) para conocer los detalles de configuración. Los agentes también pueden usar [llms.txt](https://react-simplikit.slash.page/llms.txt) para encontrar documentación de las API.

## Documentación

[Casos de uso comunes](https://react-simplikit.slash.page/es/use-cases.html) reúne las API según el problema que resuelven.

Consulta la documentación completa en [react-simplikit.slash.page](https://react-simplikit.slash.page/es).

## Estructura del repositorio

```
packages/
├── react-simplikit/    # la biblioteca
├── codemods/           # @react-simplikit/codemods
└── plugin/             # skill de agente para asistentes de programación con IA
```

## Contribuir

Las contribuciones de cualquier persona son bienvenidas. Para empezar, lee la [guía de contribución](https://react-simplikit.slash.page/es/contributing.html).

## Licencia

MIT © Viva Republica, Inc. Consulta [LICENSE](./LICENSE) para más detalles.

<a title="Toss" href="https://toss.im">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://static.toss.im/logos/png/4x/logo-toss-reverse.png">
    <img alt="Toss" src="https://static.toss.im/logos/png/4x/logo-toss.png" width="100">
  </picture>
</a>
