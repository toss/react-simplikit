import * as simplikit from 'react-simplikit';
import { useBooleanState as useFlag, useTimeout } from 'react-simplikit';
import type { useCounter } from 'react-simplikit';
import { useInterval } from './local-hooks';

const { useLongPress: usePress } = require('react-simplikit');
const simplikitCjs = require('react-simplikit');

export function Panel() {
  const [visible, { setTrue: show, setFalse: hide }] = useFlag();
  const [count, { increment }] = simplikit.useCounter(0);
  const press = usePress({ onLongPress: onPress, delayMs: 300 });
  const area = <simplikit.ImpressionArea timeThresholdMs={100} />;
  useInterval(poll, 1000);
  simplikit.useToggle();
  simplikitCjs.useTimeout({ onTimeout: close, delayMs: 100 });
  simplikit
    .useTimeout({ onTimeout: close, delayMs: 200 });

  function Shadowed(simplikit: { useTimeout: (fn: () => void, ms: number) => void }) {
    simplikit.useTimeout(close, 100);
  }

  function Inner({ useTimeout }: { useTimeout: (fn: () => void, ms: number) => void }) {
    useTimeout(close, 100);
  }

  return null;
}
