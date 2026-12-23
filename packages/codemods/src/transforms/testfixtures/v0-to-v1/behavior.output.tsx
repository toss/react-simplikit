import { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { useInterval, useIntersectionObserver, usePreservedCallback, useStorageState, useVisibilityEvent } from 'react-simplikit';
import { SavedForm } from './forms';

const observerOptions = { rootMargin: '200px' };
const DEFAULT_VISIT = { at: new Date() };

type Banner = 'welcome' | 'event';
type ClickedAt = Record<Banner, Date | undefined>;

interface Draft extends SavedForm {
  id: string;
}

interface Visit {
  count: number;
  previous?: Visit;
  theme: Theme;
}

enum Theme {
  Light = 'light',
}

export function Timers({ visible, paused, startAt }: Props) {
  const isActive = visible === true && !paused;
  const aliased = isActive;

  useInterval({ onTick: tick, delayMs: 1000, immediate: visible !== false, enabled: visible });
  useInterval({ onTick: tick, delayMs: 1000, immediate: isActive, enabled: isActive });
  useInterval({ onTick: tick, delayMs: 1000, immediate: aliased !== false, enabled: aliased });
  useInterval({ onTick: tick, delayMs: 1000, enabled: startAt != null, immediate: startAt != null });
  useInterval({ onTick: tick, delayMs: 1000, immediate: (canTick({ startAt })) !== false, enabled: canTick({ startAt }) });

  useInterval({ onTick: tick, delayMs: 1000, immediate: (!paused) && visible, enabled: !paused });
  useInterval({ onTick: tick, delayMs: 1000, immediate: paused !== false && (startAt > 0), enabled: paused });

  useInterval({ onTick: tick, delayMs: 1000, immediate: visible, enabled: visible });
  useInterval({ onTick: tick, delayMs: 1000, immediate: true });
  useInterval({ onTick: tick, delayMs: 1000, immediate: false, enabled: visible });

  return null;
}

export function List({ hasNextPage, fetchNextPage, observer }: Props) {
  const [isStuck, setIsStuck] = useState(false);
  const [ratio, setRatio] = useState(0);
  const [isSeen, setIsSeen] = useState(false);
  const [picked, setPicked] = useState(0);
  const [isShown, setIsShown] = useState(false);

  const localOptions = { threshold: 0 };
  const memoized = useMemo(() => ({ threshold: 0 }), []);

  const nextRef = useIntersectionObserver<HTMLDivElement>(
    { onIntersect: entry => {
      if (entry.isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    }, rootMargin: '200px' }
  ).bind(null /* observe again on every render, as in v0 */);

  const localRef = useIntersectionObserver({ onIntersect: observer, ...localOptions }).bind(null /* observe again on every render, as in v0 */);
  const globalRef = useIntersectionObserver({onIntersect: () => report(), }).bind(null /* observe again on every render, as in v0 */);

  const ratioRef = useIntersectionObserver({onIntersect: entry => setRatio(entry.intersectionRatio), }).bind(null /* observe again on every render, as in v0 */);
  const pickedRef = useIntersectionObserver({onIntersect: ({ intersectionRatio }) => setPicked(intersectionRatio), }).bind(null /* observe again on every render, as in v0 */);
  const visibleRef = useIntersectionObserver({onIntersect: ({ isIntersecting }) => setIsShown(isIntersecting), });
  const seenRef = useIntersectionObserver({onIntersect: entry => setIsSeen(entry.isIntersecting), }).bind(null /* observe again on every render, as in v0 */);
  const stuckRef = useIntersectionObserver({onIntersect: (entry: IntersectionObserverEntry) => setIsStuck(!entry.isIntersecting), });

  const constantRef = useIntersectionObserver({ onIntersect: observer, ...observerOptions });
  const memoizedRef = useIntersectionObserver({ onIntersect: observer, ...memoized });
  const defaultRef = useIntersectionObserver({ onIntersect: observer });

  return <button onClick={() => setIsSeen(false)} />;
}

export function Ads({ load, log, onShow }: Props) {
  const [isVisible, setIsVisible] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  const ref = useRef(null);
  const reload = useCallback(() => load(), [load]);
  const mount = useCallback(() => track(ref), [ref, setIsMounted, track]);
  const preserved = usePreservedCallback({ callback: () => load() });
  const report = () => log();
  const guarded = withGuard(() => load());

  function refresh() {
    load();
  }

  const handleVisibilityChange: (state: DocumentVisibilityState) => void = state => {
      if (state === 'visible') {
        load();
      }
    };
  useVisibilityEvent(handleVisibilityChange);
  useEffect(() => {
    handleVisibilityChange(document.visibilityState);
  }, [handleVisibilityChange]);

  const handleVisibilityChange2: (state: DocumentVisibilityState) => void = (state) => log(state);
  useVisibilityEvent(handleVisibilityChange2);
  useEffect(() => {
    handleVisibilityChange2(document.visibilityState);
  }, [handleVisibilityChange2]);
  const handleVisibilityChange3: (state: DocumentVisibilityState) => void = () => log();
  useVisibilityEvent(handleVisibilityChange3);
  useEffect(() => {
    handleVisibilityChange3(document.visibilityState);
  }, [handleVisibilityChange3]);
  const handleVisibilityChange4: (state: DocumentVisibilityState) => void = onShow.current;
  useVisibilityEvent(handleVisibilityChange4);
  useEffect(() => {
    handleVisibilityChange4(document.visibilityState);
  }, [handleVisibilityChange4]);
  const handleVisibilityChange5: (state: DocumentVisibilityState) => void = reload;
  useVisibilityEvent(handleVisibilityChange5);
  useEffect(() => {
    handleVisibilityChange5(document.visibilityState);
  }, [handleVisibilityChange5]);
  const handleVisibilityChange6: (state: DocumentVisibilityState) => void = report;
  useVisibilityEvent(handleVisibilityChange6);
  useEffect(() => {
    handleVisibilityChange6(document.visibilityState);
  }, [handleVisibilityChange6]);
  const handleVisibilityChange7: (state: DocumentVisibilityState) => void = refresh;
  useVisibilityEvent(handleVisibilityChange7);
  useEffect(() => {
    handleVisibilityChange7(document.visibilityState);
  }, [handleVisibilityChange7]);
  const handleVisibilityChange8: (state: DocumentVisibilityState) => void = guarded;
  useVisibilityEvent(handleVisibilityChange8);
  useEffect(() => {
    handleVisibilityChange8(document.visibilityState);
  }, [handleVisibilityChange8]);
  const handleVisibilityChange9: (state: DocumentVisibilityState) => void = useCallback(state => log(state), [log]);
  useVisibilityEvent(handleVisibilityChange9);
  useEffect(() => {
    handleVisibilityChange9(document.visibilityState);
  }, [handleVisibilityChange9]);

  useVisibilityEvent(state => setIsVisible(state === 'visible'), { immediate: true });
  useVisibilityEvent(mount, { immediate: true });
  useVisibilityEvent(preserved, { immediate: true });
  useVisibilityEvent(track, { immediate: true });

  useVisibilityEvent(load, {immediate:false});
  useVisibilityEvent(load, {});
  useVisibilityEvent(load);

  return null;
}

function track() {}

export function Storage<T>({ options }: Props) {
  const [clickedAt, { setValue: setClickedAt }] = useStorageState<ClickedAt>('clicked-at', { serializer: JSON.stringify, deserializer: JSON.parse,
    defaultValue: { welcome: undefined, event: undefined },
  });

  const [seen] = useStorageState<Set<string>>('seen', { serializer: JSON.stringify, deserializer: JSON.parse });

  const [draft] = useStorageState<Draft>('draft', { serializer: JSON.stringify, deserializer: JSON.parse });
  const [generic] = useStorageState<T>('generic', { serializer: JSON.stringify, deserializer: JSON.parse, ...options });
  const [custom] = useStorageState<Date>('custom', { serializer: String, deserializer: parse });

  const [visits] = useStorageState<Partial<Visit>[]>('visits', { defaultValue: [] });
  const [visit] = useStorageState<typeof DEFAULT_VISIT>('visit', { serializer: JSON.stringify, deserializer: JSON.parse });

  const [profile] = useStorageState<import('./profile').Profile>('profile', { serializer: JSON.stringify, deserializer: JSON.parse });
  const [payload] = useStorageState<Record<string, unknown>>('payload', { serializer: JSON.stringify, deserializer: JSON.parse });
  const [handlers] = useStorageState<{ close: () => void }>('handlers', { serializer: JSON.stringify, deserializer: JSON.parse });
  const [slots] = useStorageState<Array<string | undefined>>('slots', { serializer: JSON.stringify, deserializer: JSON.parse });
  const [pairs] = useStorageState<{ list: (number | undefined)[]; pair: [string, undefined] }>('pairs', { serializer: JSON.stringify, deserializer: JSON.parse });

  const [note] = useStorageState<{ text: string | undefined }>('note');
  const [untyped] = useStorageState('untyped');

  return null;
}
