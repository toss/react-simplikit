import { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { useInterval, useIntersectionObserver, usePreservedCallback, useStorageState, useVisibilityEvent } from 'react-simplikit';
import { SavedForm } from './forms';

const observerOptions = { rootMargin: '200px' };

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
  useInterval({ onTick: tick, delayMs: 1000, immediate: visible && (!paused), enabled: !paused });
  useInterval({ onTick: tick, delayMs: 1000, immediate: (startAt > 0) && paused !== false, enabled: paused });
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

  const handleVisibilityChange = (state: DocumentVisibilityState) => {
      if (state === 'visible') {
        load();
      }
    };
  useVisibilityEvent(handleVisibilityChange);
  useEffect(() => {
    handleVisibilityChange(document.visibilityState);
  });
  const handleVisibilityChange2 = (state: DocumentVisibilityState) => log(state);
  useVisibilityEvent(handleVisibilityChange2);
  useEffect(() => {
    handleVisibilityChange2(document.visibilityState);
  });
  const handleVisibilityChange3 = () => log();
  useVisibilityEvent(handleVisibilityChange3);
  useEffect(() => {
    handleVisibilityChange3();
  });
  const handleVisibilityChange4 = onShow.current;
  useVisibilityEvent(handleVisibilityChange4);
  useEffect(() => {
    handleVisibilityChange4(document.visibilityState);
  }, [handleVisibilityChange4]);
  useVisibilityEvent(reload);
  useEffect(() => {
    reload();
  }, [reload]);
  useVisibilityEvent(report);
  useEffect(() => {
    report();
  });
  useVisibilityEvent(guarded);
  useEffect(() => {
    guarded(document.visibilityState);
  }, [guarded]);
  useVisibilityEvent(state => setIsVisible(state === 'visible'), { immediate: true });
  useVisibilityEvent(mount, { immediate: true });
  useVisibilityEvent(preserved, { immediate: true });
  useVisibilityEvent(track, { immediate: true });
  useVisibilityEvent(load, { immediate: false });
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
  const [untyped] = useStorageState('untyped');

  return null;
}
