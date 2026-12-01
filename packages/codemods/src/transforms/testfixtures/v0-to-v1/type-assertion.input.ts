import { useLongPress, useTimeout } from 'react-simplikit';

const press = useLongPress(onPress, <Options>{ delay: 300 });
useTimeout(<() => void>close, 100);
