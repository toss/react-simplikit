vi.mock('react-simplikit', () => ({
  usePreservedCallback: (callback: () => void) => callback,
  useLoading: () => [false, startLoading],
  useTimeout: vi.fn(),
}));

vi.mock('react-simplikit', () => ({ usePreservedCallback: <T extends (...args: never[]) => unknown>(fn: T) => fn }));

jest.mock('react-simplikit', () => ({ usePreservedCallback: fn => fn, usePrevious: value => value, useInterval: () => {} }));

vi.mock('react-simplikit', async () => {
  const { useState } = await import('react');

  return {
    useStorageState: <T,>(key: string) => {
      const [value, setValue] = useState(storage[key] as T);

      const set = (update: (previous: T) => T) => {
        return setValue(update(value));
      };

      return [value, set] as const;
    },
  };
});

vi.mock('react-simplikit', () => ({
  useStorageState() {
    return [saved, setValue, , ];
  },
  useBooleanState: () => [true, , close],
}));

vi.mock('react-simplikit', async importOriginal => ({
  ...(await importOriginal<typeof import('react-simplikit')>()),
  ImpressionArea: ({ onImpressionStart }: { onImpressionStart: () => void }) => <button onClick={onImpressionStart} />,
}));

vi.mock('react-simplikit', async importOriginal => {
  const actual = await importOriginal<typeof import('react-simplikit')>();

  return { ...actual, useStorageState: () => [null] };
});

vi.mock('react-simplikit', () => ({ useStorageState: () => [, save] }));
