# useCopyToClipboard

`useCopyToClipboard` es un Hook de React que copia texto al portapapeles e indica si la copia se realizó correctamente.
Usa la API Clipboard, así que la copia falla cuando esa API no existe o rechaza la escritura,
como en una página servida por HTTP o en un navegador integrado en una aplicación sin permiso de portapapeles.

## Interfaz

```ts
function useCopyToClipboard(
  options?: UseCopyToClipboardOptions
): [isCopied: boolean, copy: (text: string) => Promise<boolean>];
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
  type="[isCopied: boolean, copy: (text: string) => Promise<boolean>]"
  description="Una tupla:"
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
  const [isCopied, copy] = useCopyToClipboard();

  return (
    <button onClick={() => copy(accountNumber)}>
      {isCopied ? 'Copied' : 'Copy'}
    </button>
  );
}
```

### Mostrar un toast solo cuando falla la copia

```tsx
import { useCopyToClipboard } from 'react-simplikit';

function InviteLink({ url }: { url: string }) {
  const [isCopied, copy] = useCopyToClipboard();

  const handleClick = async () => {
    const succeeded = await copy(url);

    if (!succeeded) {
      toast('Could not copy the link');
    }
  };

  return (
    <button onClick={handleClick}>
      {isCopied ? 'Link copied' : 'Copy invite link'}
    </button>
  );
}
```

## Notas

- **Gesto del usuario**: Los navegadores solo permiten copiar mientras se procesa una acción del usuario, como un clic. Llama a `copy` directamente en el manejador del evento. Una copia que se ejecuta después de un `await`, por ejemplo al terminar una solicitud, puede ser rechazada, sobre todo en Safari.
- **Copias superpuestas**: Solo la copia más reciente actualiza `isCopied`. Una copia que termina después de que empiece otra más nueva, o después de que el componente se desmonte, se resuelve igualmente con su propio resultado, pero no cambia el estado.
