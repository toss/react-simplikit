import { useDoubleClick, useTimeout } from 'react-simplikit';

const handleClick = useDoubleClick(<Options>{ doubleClick: open, delay: 300 });
useTimeout(<() => void>close, 100);
