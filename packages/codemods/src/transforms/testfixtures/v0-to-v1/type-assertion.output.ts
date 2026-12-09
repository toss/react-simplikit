import { useDoubleClick, useTimeout } from 'react-simplikit';

const handleClick = useDoubleClick(<Options>{ onDoubleClick: open, delayMs: 300 });
useTimeout({ onTimeout: <() => void>close, delayMs: 100 });
