import { useConditionalEffect, useDebouncedValue, useInputState, useIntersectionObserver, useLongPress, useOutsideClickEffect, usePreservedCallback, usePreservedReference, usePrevious, useThrottledValue } from 'react-simplikit';

const observerOptions = { threshold: 0.5 };
const longPressOptions = { onLongPress: open, delayMs: 500 };

export function Feed({ query, filters, onLongPress }: Props) {
  const ref = useIntersectionObserver<HTMLDivElement>({ onIntersect, rootMargin: '100px', threshold: 0.5 }).bind(null /* observe again on every render, as in v0 */);
  const shared = useIntersectionObserver({ onIntersect, ...observerOptions });
  const migratedRef = useIntersectionObserver({ onIntersect, threshold: 0.5 });
  const press = useLongPress({ onLongPress, delayMs: 800, moveThreshold: { x: 10 } });
  const plainPress = useLongPress({onLongPress: () => open(), delayMs: 300});
  const multiLinePress = useLongPress({
    onLongPress: open,
    delayMs: 800,
  });
  const barePress = useLongPress({ onLongPress });
  const migratedPress = useLongPress(longPressOptions);
  const submit = usePreservedCallback({ callback: handleSubmit });
  const typedSubmit = usePreservedCallback<[string], void>({ callback: (value: string) => send(value) });
  const migratedSubmit = usePreservedCallback({ callback: handleSubmit });
  const [name, setName] = useInputState('', { transformValue });
  const [plainName] = useInputState('');
  const [migratedName] = useInputState('', { transformValue: trim });
  const previousUser = usePrevious(user, { equalityFn: isSameUser });
  const previousPage = usePrevious(page);
  const preserved = usePreservedReference(filters, { equalityFn: (a, b) => a.id === b.id });
  const migratedPreserved = usePreservedReference(filters, { equalityFn: isSameFilters });
  const debouncedQuery = useDebouncedValue(query, { debounceMs: 300 });
  const leadingQuery = useDebouncedValue(query, { debounceMs: 300, leading: true });
  const sharedQuery = useDebouncedValue(query, { debounceMs: 300, ...debounceOptions });
  const migratedQuery = useDebouncedValue(query, { debounceMs: 300 });
  const throttledY = useThrottledValue(scrollY, { throttleMs: 100 });
  const migratedY = useThrottledValue(scrollY, { throttleMs: 100, trailing: false });

  useOutsideClickEffect(element, { onOutsideClick: close });
  useOutsideClickEffect([first, second], { onOutsideClick: () => setOpen(false) });
  useOutsideClickEffect(element, { onOutsideClick: close });
  useConditionalEffect(effect, [page], { condition: isPageChanged });
  useConditionalEffect(effect, [page], { condition: isPageChanged });

  return null;
}
