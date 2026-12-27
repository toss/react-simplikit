# Web móvil

Una colección de Hooks y utilidades de React que resuelven los retos de interfaz más habituales en entornos de web móvil.

## ¿Por qué estos Hooks?

El desarrollo web para móvil trae consigo retos que no existen en escritorio. Cada uno de ellos tiene una API en `react-simplikit`:

| Problema                                                                            | Qué usar                                                                                           |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Un elemento fijado abajo queda oculto tras el teclado en pantalla                   | [useAvoidKeyboard](/es/hooks/useAvoidKeyboard)                                                     |
| Leer la altura del teclado o si está visible                                        | [useKeyboardHeight](/es/hooks/useKeyboardHeight), [isKeyboardVisible](/es/utils/isKeyboardVisible) |
| Bloquear el desplazamiento del body mientras hay un bottom sheet o un modal abierto | [useBodyScrollLock](/es/hooks/useBodyScrollLock)                                                   |
| Respetar la muesca y el indicador de inicio                                         | [useSafeAreaInset](/es/hooks/useSafeAreaInset), [getSafeAreaInset](/es/utils/getSafeAreaInset)     |
| Seguir el área que el usuario ve realmente                                          | [useVisualViewport](/es/hooks/useVisualViewport)                                                   |
| Mostrar u ocultar una cabecera según la dirección del desplazamiento                | [useScrollDirection](/es/hooks/useScrollDirection)                                                 |
| Adaptar el contenido a la conexión de red                                           | [useNetworkStatus](/es/hooks/useNetworkStatus)                                                     |
| Pausar el trabajo cuando la página pasa a segundo plano                             | [usePageVisibility](/es/hooks/usePageVisibility)                                                   |
| Distinguir la plataforma                                                            | [isIOS](/es/utils/isIOS), [isAndroid](/es/utils/isAndroid)                                         |

Cada entrada es una importación con nombre desde `react-simplikit`, y la [referencia](/es/reference) las lista junto con todo lo demás.

## Inicio rápido

```bash
npm install react-simplikit
```

### Ejemplo de botón CTA

Este ejemplo mantiene un botón fijado en la parte inferior por encima del teclado.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```

### Ejemplo de campo de chat

Este ejemplo mantiene el campo de entrada del chat por encima del teclado.

```tsx
import { useState } from 'react';
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();
  const [message, setMessage] = useState('');

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        display: 'flex',
        gap: '8px',
        padding: '12px',
        ...style,
      }}
    >
      <input
        type="text"
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder="Type a message..."
        style={{ flex: 1 }}
      />
      <button>Send</button>
    </div>
  );
}
```

### Espacio adicional sobre el teclado

`safeAreaBottom` desplaza el elemento más hacia arriba mientras el teclado está abierto. No tiene efecto cuando el teclado está oculto, así que usa [useSafeAreaInset](/es/hooks/useSafeAreaInset) para que el elemento no quede debajo del indicador de inicio.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard({ safeAreaBottom: 34 });

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```
