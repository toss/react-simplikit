import { ImpressionArea, subscribeKeyboardHeight, useBooleanState, useCounter, useDoubleClick, useInterval, useStorageState, useThrottle, useThrottledCallback, useTimeout } from 'react-simplikit';
import { POLL_MS } from './constants';
import * as simplikitNs from 'react-simplikit';

export function useFlag() {
  const [value, { setTrue, setFalse, toggle }] = useBooleanState();
  return [value, setTrue, setFalse, toggle] as const;
}

export function Panel({ edges, options, ...props }: Props) {
  const flag = useBooleanState();
  const [token, ...actions] = useStorageState('token');
  const [isOpen, open = noop] = useBooleanState();
  const [key, setKey, refreshKey, extra] = useStorageState('key');
  const { 0: first } = useBooleanState();
  const typed: readonly [boolean, () => void] = useBooleanState();
  const counter = useCounter(0);
  const { count = 0, increment } = useCounter(1);
  const { count: c, ['reset']: r } = useCounter(1);
  const [steps] = useCounter();
  useInterval({ onTick: poll, delayMs: POLL_MS });
  useInterval(...args);
  const handleClick = useDoubleClick(options);
  const handleSpread = useDoubleClick({ ...options, delayMs: 300 });
  const handleComputed = useDoubleClick({ [key]: open });
  const save = useThrottle(persist, 1000, { leading: edges?.includes('leading') ?? true, trailing: edges?.includes('trailing') ?? true });
  const track = useThrottle(persist, 1000, throttleOptions);
  const scroll = useThrottledCallback({ callback: track, throttleMs: 16, edges: [EDGE] });

  useTimeout(close, (1000));
  useInterval((poll), { delay: 1000 });
  useInterval(poll /* tick */, 1000);
  useTimeout(close, // ms
    1000);
  const { ...counterActions } = useCounter();
  subscribeKeyboardHeight({ callback: setHeight });
  useInterval(poll, ({ delay: 1000 }) as IntervalOptions);
  const [isHidden, /* shows */ show, hide] = useBooleanState();
  const {
    count: total, // the total
    reset,
  } = useCounter();
  const clamp = useThrottle(persist, 1000, { edges: [/* only */ 'leading'] });

  return <ImpressionArea {...props} timeThresholdMs={100} />;
}

const legacy = require('@react-simplikit/mobile');

import simplikitTs = require('react-simplikit');
vi.mock('react-simplikit', () => ({ useBooleanState: () => [true, { setTrue: vi.fn(), setFalse: vi.fn(), toggle: vi.fn() }] }));
export default useCounter;
vi.mock('./other');
jest.spyOn(console, 'log');
jest.spyOn(simplikitNs, 'useToggle');
jest.spyOn(simplikitNs, 'useCounter').mockReturnValue({ count: 1 });
