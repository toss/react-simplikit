export type OptionChange = {
  index: number;
  renames: Record<string, string>;
  edges?: true;
  valueType?: true;
};

export type ArgumentChange = {
  index: number;
  key: string;
  renames?: Record<string, string>;
};

export const OPTION_CHANGES: Record<string, OptionChange> = {
  useAvoidKeyboard: { index: 0, renames: { transitionDuration: 'transitionDurationMs' } },
  useDebouncedCallback: { index: 0, renames: { onChange: 'callback', timeThreshold: 'debounceMs' }, valueType: true },
  useDoubleClick: { index: 0, renames: { click: 'onClick', doubleClick: 'onDoubleClick', delay: 'delayMs' } },
  useImpressionRef: { index: 0, renames: { timeThreshold: 'timeThresholdMs' } },
  useThrottle: { index: 2, renames: {}, edges: true },
  useThrottledCallback: {
    index: 0,
    renames: { onChange: 'callback', timeThreshold: 'throttleMs' },
    edges: true,
    valueType: true,
  },
};

export const ARGUMENT_CHANGES: Record<string, ArgumentChange> = {
  useConditionalEffect: { index: 2, key: 'condition' },
  useDebouncedValue: { index: 1, key: 'debounceMs' },
  useInputState: { index: 1, key: 'transformValue' },
  useIntersectionObserver: { index: 0, key: 'onIntersect' },
  useLongPress: { index: 0, key: 'onLongPress', renames: { delay: 'delayMs' } },
  useOutsideClickEffect: { index: 1, key: 'onOutsideClick' },
  usePreservedCallback: { index: 0, key: 'callback' },
  usePreservedReference: { index: 1, key: 'equalityFn' },
  usePrevious: { index: 1, key: 'equalityFn' },
  useThrottledValue: { index: 1, key: 'throttleMs' },
};

export const TUPLE_ACTIONS: Record<string, string[]> = {
  useBooleanState: ['setTrue', 'setFalse', 'toggle'],
  useStorageState: ['setValue', 'refresh'],
};

export const IMPRESSION_AREA_CHANGE: OptionChange = { index: 0, renames: { timeThreshold: 'timeThresholdMs' } };

export const CHANGED_EXPORTS = new Set([
  ...Object.keys(OPTION_CHANGES),
  ...Object.keys(ARGUMENT_CHANGES),
  ...Object.keys(TUPLE_ACTIONS),
  'useCounter',
  'useInterval',
  'useTimeout',
  'subscribeKeyboardHeight',
  'ImpressionArea',
]);
