import { ImpressionArea, subscribeKeyboardHeight, useAvoidKeyboard, useDebouncedCallback, useDoubleClick, useImpressionRef, useLongPress, useThrottle, useThrottledCallback } from 'react-simplikit';

export function Card({ delay }: { delay: number }) {
  const handleClick = useDoubleClick({ click: select, doubleClick: open, delay: 300 });
  const handleShorthand = useDoubleClick({ click() {}, 'doubleClick': open, delay });
  const handleMigrated = useDoubleClick({ onClick: select, onDoubleClick: open, delayMs: 300 });
  const longPress = useLongPress(onLongPress, { delay: 800, moveThreshold: { x: 10 } });
  const plainLongPress = useLongPress(onLongPress);
  const style = useAvoidKeyboard({ transitionDuration: 300 } as const);
  const ref = useImpressionRef<HTMLDivElement>({ onImpressionStart, timeThreshold: 1000 });
  const search = useDebouncedCallback({ onChange: setQuery, timeThreshold: 300, leading: true });
  const save = useThrottledCallback({ onChange: setDraft, timeThreshold: 500, edges: ['trailing'] });
  const idle = useThrottledCallback({ onChange: setIdle, timeThreshold: 500, 'edges': [] });
  const throttled = useThrottle(persist, 1000, { edges: ['leading'] });
  const scroll = useThrottle(track, 16, { edges: ["leading", "trailing"] });
  const plain = useThrottle(track, 16);
  const typed = useDebouncedCallback<string>({ onChange: setQuery, timeThreshold: 300 });
  const typedThrottle = useThrottledCallback<number>({ onChange: setPage, timeThreshold: 300 });
  const unsubscribe = subscribeKeyboardHeight({ callback: setHeight, immediate: false });
  const unsubscribeQuoted = subscribeKeyboardHeight({ callback: setHeight, 'immediate': true });
  const constEdges = useThrottle(track, 16, { edges: ['trailing'] as const });

  return (
    <section>
      <ImpressionArea timeThreshold={1000} onImpressionStart={onImpressionStart}>
        <ImpressionArea timeThresholdMs={500} />
      </ImpressionArea>
    </section>
  );
}
