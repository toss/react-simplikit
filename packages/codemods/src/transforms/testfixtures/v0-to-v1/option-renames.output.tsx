import { ImpressionArea, subscribeKeyboardHeight, useAvoidKeyboard, useDebouncedCallback, useDoubleClick, useImpressionRef, useLongPress, useThrottle, useThrottledCallback } from 'react-simplikit';

export function Card({ delay }: { delay: number }) {
  const handleClick = useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 });
  const handleShorthand = useDoubleClick({ onClick() {}, 'onDoubleClick': open, delayMs: delay });
  const handleMigrated = useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 });
  const longPress = useLongPress({ onLongPress, delayMs: 800, moveThreshold: { x: 10 } });
  const plainLongPress = useLongPress({ onLongPress });
  const style = useAvoidKeyboard({ transitionDurationMs: 300 } as const);
  const ref = useImpressionRef<HTMLDivElement>({ onImpressionStart, timeThresholdMs: 1000 });
  const search = useDebouncedCallback({ callback: setQuery, debounceMs: 300, leading: true });
  const save = useThrottledCallback({ callback: setDraft, throttleMs: 500, leading: false, trailing: true });
  const idle = useThrottledCallback({ callback: setIdle, throttleMs: 500, leading: false, trailing: false });
  const throttled = useThrottle(persist, 1000, { leading: true, trailing: false });
  const scroll = useThrottle(track, 16, { leading: true, trailing: true });
  const plain = useThrottle(track, 16);
  const typed = useDebouncedCallback<(value: string) => void>({ callback: setQuery, debounceMs: 300 });
  const typedThrottle = useThrottledCallback<(value: number) => void>({ callback: setPage, throttleMs: 300 });
  const unsubscribe = subscribeKeyboardHeight({ callback: setHeight, immediate: false });
  const unsubscribeQuoted = subscribeKeyboardHeight({ callback: setHeight, 'immediate': true });
  const constEdges = useThrottle(track, 16, { leading: false, trailing: true });

  return (
    <section>
      <ImpressionArea timeThresholdMs={1000} onImpressionStart={onImpressionStart}>
        <ImpressionArea timeThresholdMs={500} />
      </ImpressionArea>
    </section>
  );
}
