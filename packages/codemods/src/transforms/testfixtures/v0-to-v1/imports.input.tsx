import * as simplikit from 'react-simplikit';
import { useBooleanState as useFlag, useTimeout } from 'react-simplikit';
import type { useCounter } from 'react-simplikit';
import { useInterval } from './local-hooks';

const { useLongPress: usePress } = require('react-simplikit');
const simplikitCjs = require('react-simplikit');

export function Panel() {
  const [visible, show, hide] = useFlag();
  const { count, increment } = simplikit.useCounter(0);
  const press = usePress(onPress, { delay: 300 });
  const area = <simplikit.ImpressionArea timeThreshold={100} />;
  useInterval(poll, 1000);
  simplikit.useToggle();
  simplikitCjs.useTimeout(close, 100);
  simplikit
    .useTimeout(close, 200);

  function Shadowed(simplikit: { useTimeout: (fn: () => void, ms: number) => void }) {
    simplikit.useTimeout(close, 100);
  }

  function Inner({ useTimeout }: { useTimeout: (fn: () => void, ms: number) => void }) {
    useTimeout(close, 100);
  }

  return null;
}
