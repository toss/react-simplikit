import { ImpressionArea, useInterval, useTimeout } from 'react-simplikit';

const POLL_MS = 5 * 1000;
const options = { onTimeout: close, delayMs: 100 };
const intervalOptions = { delay: 1000 };
const aliased = intervalOptions;
const first = second;
const second = first;

export function Poller({ enabled, onClose }: { enabled: boolean; onClose: () => void }) {
  useInterval({ onTick: poll, delayMs: 1000 });
  useInterval({ onTick: () => poll(), delayMs: POLL_MS });
  useInterval({ onTick: poll, delayMs: -1 });
  useInterval({ onTick: poll, delayMs: 1000, immediate: true });
  useInterval({
    onTick: poll,
    delayMs: POLL_MS,
    enabled,
  });
  useInterval({onTick: poll, delayMs: 1000});
  useInterval({ onTick: poll, delayMs: 1000 });

  useTimeout({ onTimeout: close, delayMs: 3000 });
  useTimeout({ onTimeout: () => close() });
  useTimeout({ onTimeout: onClose, delayMs: enabled ? 100 : 200 });
  useTimeout({ onTimeout: close, delayMs: 3000 });
  useTimeout(options);
  useTimeout();

  return null;
}

export function Shadow() {
  const intervalOptions = 5;
  useInterval(poll, aliased);
  useInterval(poll, first);

  return null;
}

export function Banner({ onClose }: { onClose: () => void }) {
  useTimeout({ onTimeout: onClose });
  useTimeout(({ onTimeout: onClose }));
  useTimeout({ onTimeout: () => setContent(<ImpressionArea timeThresholdMs={1000} />), delayMs: 100 });

  return null;
}
