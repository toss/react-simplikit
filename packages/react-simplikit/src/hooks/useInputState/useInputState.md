# useInputState

`useInputState` is a React hook that manages an input state with optional value transformation.
The returned `onChange` handler works with both `<input>` and `<textarea>` elements.

## Interface

```ts
function useInputState(
  initialValue: string | (() => string) = '',
  options?: Object
): [
  value: string,
  onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>,
];
```

### Parameters

<Interface
  name="initialValue"
  type="string | (() => string)"
  description='The initial value of the input. Defaults to an empty string (<code>""</code>).'
/>

<Interface
  name="options"
  type="Object"
  description="The options object."
  :nested="[
    {
      name: 'options.transformValue',
      type: '(nextValue: string, previousValue: string) => string',
      required: false,
      defaultValue: '(nextValue: string) => nextValue',
      description:
        'A function to transform the input value. The previous state value is available as its second argument. Defaults to an identity function that returns the next input unchanged.',
    },
  ]"
/>

### Return Value

<Interface
  name=""
  type="[value: string, onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>]"
  description="A tuple containing:"
  :nested="[
    {
      name: 'value',
      type: 'string',
      required: false,
      description: 'The current state value.',
    },
    {
      name: 'onChange',
      type: 'ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>',
      required: false,
      description: 'A function to update the state.',
    },
  ]"
/>

## Example

```tsx
function Example() {
  const [value, onChange] = useInputState('');
  return (
    <>
      <input type="text" value={value} onChange={onChange} />
      <textarea value={value} onChange={onChange} />
    </>
  );
}
```
