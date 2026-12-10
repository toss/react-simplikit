# useCopyToClipboard

`useCopyToClipboard` es un Hook de React que copia texto al portapapeles e indica si la copia se realizó correctamente.
Usa la API Clipboard y recurre a `document.execCommand('copy')` cuando esa API no existe o rechaza la escritura,
como en una página servida por HTTP o en un navegador integrado en una aplicación sin permiso de portapapeles.

## Interfaz

```ts
function useCopyToClipboard(
  options?: UseCopyToClipboardOptions
): UseCopyToClipboardReturn;
```

### Parámetros

<Interface
  name="options"
  type="UseCopyToClipboardOptions"
  description="Opciones del Hook."
  :nested="[
    {
      name: 'options.resetDelayMs',
      type: 'number',
      required: false,
      defaultValue: '2000',
      description:
        'El tiempo en milisegundos durante el que <code>isCopied</code> permanece en <code>true</code> después de una copia correcta.',
    },
  ]"
/>

### Valor de retorno

<Interface
  name=""
  type="UseCopyToClipboardReturn"
  description="Un objeto con el estado de la copia y la función para copiar."
  :nested="[
    {
      name: 'isCopied',
      type: 'boolean',
      required: false,
      description:
        '<code>true</code> durante <code>resetDelayMs</code> después de una copia correcta; de lo contrario, <code>false</code>.',
    },
    {
      name: 'copy',
      type: '(text: string) => Promise<boolean>',
      required: false,
      description:
        'Una función que copia el texto y se resuelve con <code>true</code> si la copia se realizó correctamente; de lo contrario, con <code>false</code>. Nunca se rechaza.',
    },
  ]"
/>

## Ejemplo

### Cambiar la etiqueta del botón después de copiar

```tsx
import { useCopyToClipboard } from 'react-simplikit';

function AccountNumber({ accountNumber }: { accountNumber: string }) {
  const { isCopied, copy } = useCopyToClipboard();

  return (
    <button onClick={() => copy(accountNumber)}>
      {isCopied ? 'Copied' : 'Copy'}
    </button>
  );
}
```

### Mostrar un toast con el resultado

```tsx
import { useCopyToClipboard } from 'react-simplikit';

function InviteLink({ url }: { url: string }) {
  const { copy } = useCopyToClipboard();

  const handleClick = async () => {
    const succeeded = await copy(url);

    toast(succeeded ? 'Link copied' : 'Could not copy the link');
  };

  return <button onClick={handleClick}>Copy invite link</button>;
}
```

## Notas

- **Gesto del usuario**: Los navegadores solo permiten copiar mientras se procesa una acción del usuario, como un clic. Llama a `copy` directamente en el manejador del evento. Una copia que se ejecuta después de un `await`, por ejemplo al terminar una solicitud, puede ser rechazada, sobre todo en Safari.
- **Alternativa**: La alternativa selecciona un `textarea` oculto para copiar desde él, luego lo elimina y devuelve el foco al elemento que lo tenía.
