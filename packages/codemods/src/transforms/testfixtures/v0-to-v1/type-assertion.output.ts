import { useLongPress, useTimeout } from 'react-simplikit';

const press = useLongPress(onPress, <Options>{ delayMs: 300 });
useTimeout({ onTimeout: <() => void>close, delayMs: 100 });
