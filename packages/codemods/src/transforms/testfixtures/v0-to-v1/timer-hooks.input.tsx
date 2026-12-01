import { ImpressionArea, useInterval, useTimeout } from 'react-simplikit';

const POLL_MS = 5 * 1000;
const options = { onTimeout: close, delayMs: 100 };
const intervalOptions = { delay: 1000 };
const aliased = intervalOptions;
const first = second;
const second = first;

export function Poller({ enabled, onClose }: { enabled: boolean; onClose: () => void }) {
  useInterval(poll, 1000);
  useInterval(() => poll(), POLL_MS);
  useInterval(poll, -1);
  useInterval(poll, { delay: 1000, immediate: true });
  useInterval(poll, {
    delay: POLL_MS,
    enabled,
  });
  useInterval(poll, {delay: 1000});
  useInterval({ onTick: poll, delayMs: 1000 });

  useTimeout(close, 3000);
  useTimeout(() => close());
  useTimeout(onClose, enabled ? 100 : 200);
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
  useTimeout(onClose);
  useTimeout((onClose));
  useTimeout(() => setContent(<ImpressionArea timeThreshold={1000} />), 100);

  return null;
}
