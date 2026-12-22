import { createContext, ReactNode, useContext, useState } from 'react';

type ProviderProps<ContextValuesType> = (ContextValuesType & { children: ReactNode }) | { children: ReactNode };

/**
 * @description
 * `buildContext` is a helper function that reduces repetitive code when defining React Context.
 *
 * @template {object} ContextValuesType - The shape of the values the context holds.
 * @param {string} contextName - The name of the context.
 * @param {ContextValuesType} [defaultContextValues] - The default values to be passed to the context.
 *
 * @returns {[Provider: (props: ProviderProps<ContextValuesType>) => JSX.Element, useContext: () => ContextValuesType]} A tuple of the form :
 * - Provider `(props: ProviderProps<ContextValuesType>) => JSX.Element` - The component that provides the context;
 * - useContext `() => ContextValuesType` - The hook that uses the context;
 *
 * @example
 * const [Provider, useContext] = buildContext<{ title: string }>('TestContext', { title: 'Default title' });
 *
 * function Inner() {
 *   const { title } = useContext();
 *   return <div>{title}</div>;
 * }
 *
 * function Page() {
 *   return (
 *     <Provider title="Hello">
 *       <Inner />
 *     </Provider>
 *   );
 * }
 */
export function buildContext<ContextValuesType extends object>(
  contextName: string,
  defaultContextValues?: ContextValuesType
) {
  const Context = createContext<ContextValuesType | undefined>(defaultContextValues ?? undefined);

  function Provider({ children, ...contextValues }: ProviderProps<ContextValuesType>) {
    const [value, setValue] = useState(contextValues);

    const entries = Object.entries(contextValues);
    const previousEntries = Object.entries(value);

    if (
      entries.length !== previousEntries.length ||
      entries.some(([key, item], index) => {
        const [previousKey, previousItem] = previousEntries[index];
        return key !== previousKey || !Object.is(item, previousItem);
      })
    ) {
      setValue(contextValues);
    }

    return (
      <Context.Provider value={entries.length > 0 ? (value as ContextValuesType) : undefined}>
        {children}
      </Context.Provider>
    );
  }

  Provider.displayName = `${contextName}Provider`;

  function useInnerContext() {
    const context = useContext(Context);

    if (context != null) {
      return context;
    }

    if (defaultContextValues != null) {
      return defaultContextValues;
    }

    throw new Error(`\`${contextName}Context\` must be used within \`${contextName}Provider\``);
  }

  return [Provider, useInnerContext] as const;
}
