import { memo } from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderSSR } from '../../_internal/test-utils/renderSSR.tsx';

import { buildContext } from './buildContext.tsx';

describe('buildContext', () => {
  type TestContextType = {
    title: string;
  };

  const defaultValues: TestContextType = {
    title: 'default title',
  };

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create context with provider and hook', () => {
    const [Provider, useContext] = buildContext<TestContextType>('Test');
    expect(Provider).toBeDefined();
    expect(useContext).toBeDefined();
  });

  it('should provide and consume context values', async () => {
    const [Provider, useContext] = buildContext<TestContextType>('Test');

    function TestComponent() {
      const context = useContext();
      return <h1>{context.title}</h1>;
    }

    await renderSSR(() => (
      <Provider title="test title">
        <TestComponent />
      </Provider>
    ));

    expect(await screen.findByText('test title')).toBeInTheDocument();
  });

  it('should provide and consume default values', async () => {
    const [Provider, useContext] = buildContext<TestContextType>('Test', defaultValues);

    function TestComponent() {
      const context = useContext();
      return <h1>{context.title}</h1>;
    }

    await renderSSR(() => (
      <Provider>
        <TestComponent />
      </Provider>
    ));

    expect(await screen.findByText('default title')).toBeInTheDocument();
  });

  it('should use the closest context provider', async () => {
    const [Provider, useContext] = buildContext<TestContextType>('Test', defaultValues);

    function TestComponent({ testId }: { testId: string }) {
      const context = useContext();
      return <h1 data-testid={testId}>{context.title}</h1>;
    }

    await renderSSR(() => (
      <Provider title="outer title">
        <div data-testid="outer-scope">
          <TestComponent testId="outer-component" />
          <Provider title="inner title">
            <div data-testid="inner-scope">
              <TestComponent testId="inner-component" />
            </div>
          </Provider>
        </div>
      </Provider>
    ));

    const outerComponent = screen.getByTestId('outer-component');
    const innerComponent = screen.getByTestId('inner-component');

    expect(outerComponent).toHaveTextContent('outer title');
    expect(innerComponent).toHaveTextContent('inner title');

    const outerScope = screen.getByTestId('outer-scope');
    const innerScope = screen.getByTestId('inner-scope');

    expect(outerScope).toContainElement(innerScope);
    expect(innerScope).toContainElement(innerComponent);
    expect(outerScope).toContainElement(outerComponent);
  });

  it('should throw error when used outside provider', async () => {
    const [, useContext] = buildContext<TestContextType>('Test');

    function TestComponent() {
      const context = useContext();
      return <h1>{context.title}</h1>;
    }

    await expect(async () => await renderSSR(() => <TestComponent />)).rejects.toThrow(
      '`TestContext` must be used within `TestProvider`'
    );
  });

  it('should throw error when no values available', async () => {
    const [Provider, useContext] = buildContext<TestContextType>('Test');

    function TestComponent() {
      const context = useContext();
      return <h1>{context.title}</h1>;
    }

    await expect(
      async () =>
        await renderSSR(() => (
          <Provider>
            <TestComponent />
          </Provider>
        ))
    ).rejects.toThrow();
  });
  it('should name the provider after the context for devtools', () => {
    const [Provider] = buildContext<TestContextType>('Test');

    expect(Provider.displayName).toBe('TestProvider');
  });

  describe('when the provided props change between renders', () => {
    type Values = { a?: number; b?: number };

    function setup(defaultContextValues?: Values) {
      const [Provider, useContext] = buildContext<Values>('Test', defaultContextValues);
      const onRender = vi.fn();
      const Consumer = memo(function Consumer() {
        onRender(useContext());
        return null;
      });

      return { Provider, Consumer, onRender };
    }

    it('should drop a removed value', () => {
      const { Provider, Consumer, onRender } = setup();
      const { rerender } = render(
        <Provider a={1} b={2}>
          <Consumer />
        </Provider>
      );

      rerender(
        <Provider a={1}>
          <Consumer />
        </Provider>
      );

      expect(onRender).toHaveBeenLastCalledWith({ a: 1 });
      expect(console.error).not.toHaveBeenCalled();
    });

    it('should provide an added value', () => {
      const { Provider, Consumer, onRender } = setup();
      const { rerender } = render(
        <Provider a={1}>
          <Consumer />
        </Provider>
      );

      rerender(
        <Provider a={1} b={2}>
          <Consumer />
        </Provider>
      );

      expect(onRender).toHaveBeenLastCalledWith({ a: 1, b: 2 });
      expect(console.error).not.toHaveBeenCalled();
    });

    it('should provide a changed value', () => {
      const { Provider, Consumer, onRender } = setup();
      const { rerender } = render(
        <Provider a={1}>
          <Consumer />
        </Provider>
      );

      rerender(
        <Provider a={2}>
          <Consumer />
        </Provider>
      );

      expect(onRender).toHaveBeenLastCalledWith({ a: 2 });
    });

    it('should follow a key change when the value stays the same', () => {
      const { Provider, Consumer, onRender } = setup();
      const { rerender } = render(
        <Provider a={1}>
          <Consumer />
        </Provider>
      );

      rerender(
        <Provider b={1}>
          <Consumer />
        </Provider>
      );

      expect(onRender).toHaveBeenLastCalledWith({ b: 1 });
    });

    it('should fall back to the default values when every value is removed', () => {
      const { Provider, Consumer, onRender } = setup({ a: 0, b: 0 });
      const { rerender } = render(
        <Provider a={1} b={2}>
          <Consumer />
        </Provider>
      );

      rerender(
        <Provider>
          <Consumer />
        </Provider>
      );

      expect(onRender).toHaveBeenLastCalledWith({ a: 0, b: 0 });
    });

    it('should throw when every value is removed and there are no default values', () => {
      const { Provider, Consumer } = setup();
      const { rerender } = render(
        <Provider a={1} b={2}>
          <Consumer />
        </Provider>
      );

      expect(() =>
        rerender(
          <Provider>
            <Consumer />
          </Provider>
        )
      ).toThrow('`TestContext` must be used within `TestProvider`');
    });

    it('should replace the default values when values arrive after the first render', () => {
      const { Provider, Consumer, onRender } = setup({ a: 0 });
      const { rerender } = render(
        <Provider>
          <Consumer />
        </Provider>
      );

      rerender(
        <Provider a={1}>
          <Consumer />
        </Provider>
      );

      expect(onRender).toHaveBeenLastCalledWith({ a: 1 });
    });

    it('should not re-render consumers when nothing changed', () => {
      const { Provider, Consumer, onRender } = setup();
      const { rerender } = render(
        <Provider a={1} b={2}>
          <Consumer />
        </Provider>
      );

      rerender(
        <Provider a={1} b={2}>
          <Consumer />
        </Provider>
      );

      expect(onRender).toHaveBeenCalledTimes(1);
    });
  });
});
