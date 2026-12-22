import { useCallback, useMemo, useRef, useState } from 'react';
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

  useInterval(tick, { delay: 1000, immediate: true, enabled: visible });
  useInterval(tick, { delay: 1000, immediate: true, enabled: isActive });
  useInterval(tick, { delay: 1000, immediate: true, enabled: aliased });
  useInterval(tick, { delay: 1000, enabled: startAt != null, immediate: true });
  useInterval(tick, { delay: 1000, immediate: true, enabled: canTick({ startAt }) });

  useInterval(tick, { delay: 1000, immediate: visible, enabled: !paused });
  useInterval(tick, { delay: 1000, immediate: startAt > 0, enabled: paused });

  useInterval(tick, { delay: 1000, immediate: visible, enabled: visible });
  useInterval(tick, { delay: 1000, immediate: true });
  useInterval(tick, { delay: 1000, immediate: false, enabled: visible });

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
    entry => {
      if (entry.isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    },
    { rootMargin: '200px' }
  );

  const localRef = useIntersectionObserver(observer, localOptions);
  const globalRef = useIntersectionObserver(() => report(), {});

  const ratioRef = useIntersectionObserver(entry => setRatio(entry.intersectionRatio), {});
  const pickedRef = useIntersectionObserver(({ intersectionRatio }) => setPicked(intersectionRatio), {});
  const visibleRef = useIntersectionObserver(({ isIntersecting }) => setIsShown(isIntersecting), {});
  const seenRef = useIntersectionObserver(entry => setIsSeen(entry.isIntersecting), {});
  const stuckRef = useIntersectionObserver((entry: IntersectionObserverEntry) => setIsStuck(!entry.isIntersecting), {});

  const constantRef = useIntersectionObserver(observer, observerOptions);
  const memoizedRef = useIntersectionObserver(observer, memoized);
  const defaultRef = useIntersectionObserver(observer);

  return <button onClick={() => setIsSeen(false)} />;
}

export function Ads({ load, log, onShow }: Props) {
  const [isVisible, setIsVisible] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  const ref = useRef(null);
  const reload = useCallback(() => load(), [load]);
  const mount = useCallback(() => track(ref), [ref, setIsMounted, track]);
  const preserved = usePreservedCallback(() => load());
  const report = () => log();
  const guarded = withGuard(() => load());

  function refresh() {
    load();
  }

  useVisibilityEvent(
    state => {
      if (state === 'visible') {
        load();
      }
    },
    { immediate: true }
  );

  useVisibilityEvent((state) => log(state), { immediate: true });
  useVisibilityEvent(() => log(), { immediate: true });
  useVisibilityEvent(onShow.current, { immediate: true });
  useVisibilityEvent(reload, {
    immediate: true,
  });
  useVisibilityEvent(report, {immediate:true});
  useVisibilityEvent(refresh, { immediate: true });
  useVisibilityEvent(guarded, { immediate: true });
  useVisibilityEvent(useCallback(state => log(state), [log]), { immediate: true });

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
  const [clickedAt, setClickedAt] = useStorageState<ClickedAt>('clicked-at', {
    defaultValue: { welcome: undefined, event: undefined },
  });

  const [seen] = useStorageState<Set<string>>('seen');

  const [draft] = useStorageState<Draft>('draft', {});
  const [generic] = useStorageState<T>('generic', options);
  const [custom] = useStorageState<Date>('custom', { serializer: String, deserializer: parse });

  const [visits] = useStorageState<Partial<Visit>[]>('visits', { defaultValue: [] });
  const [visit] = useStorageState<typeof DEFAULT_VISIT>('visit');

  const [profile] = useStorageState<import('./profile').Profile>('profile');
  const [payload] = useStorageState<Record<string, unknown>>('payload');
  const [handlers] = useStorageState<{ close: () => void }>('handlers');
  const [slots] = useStorageState<Array<string | undefined>>('slots');
  const [pairs] = useStorageState<{ list: (number | undefined)[]; pair: [string, undefined] }>('pairs');

  const [note] = useStorageState<{ text: string | undefined }>('note');
  const [untyped] = useStorageState('untyped');

  return null;
}
