import { useBooleanState, useCounter, useStorageState } from 'react-simplikit';

export function Dialog() {
  const [isOpen, { setTrue, setFalse, toggle }] = useBooleanState(false);
  const [isLoading, { setTrue: startLoading, setFalse: stopLoading }] = useBooleanState();
  const [isExpanded, { toggle: toggleExpanded }] = useBooleanState(true);
  const [isChecked] = useBooleanState();
  const [, { setTrue: openMenu }] = useBooleanState();
  const [isPinned, { setTrue: pin }] = useBooleanState();
  const [isMuted, muted] = useBooleanState();
  muted.toggle();
  const [isLocked, lockActions] = useBooleanState();
  const { toggle: toggleLock } = lockActions;
  const [isOn, switchActions] = useBooleanState();
  switchActions['toggle']();
  const [isShown, { setTrue: show }] = useBooleanState();
  const [isVisible, { setTrue: reveal }] = useBooleanState();
  const onReveal = reveal;
  const [isBusy, { setTrue: startBusy }] = useBooleanState();
  startBusy.call(null);
  const [isDirty, { setTrue: markDirty }] = useBooleanState();
  items.map(markDirty => markDirty.toggle);
  const [draft, { setValue: saveDraft }] = useStorageState('draft');
  const save = saveDraft;

  const [token, { setValue: setToken, refresh: refreshToken }] = useStorageState<string>('token');
  const [theme, { setValue }] = useStorageState('theme', { defaultValue: 'light' });
  const [locale, { refresh }] = useStorageState('locale');

  const [count, { increment, decrement }] = useCounter(0, { min: 0 });
  const [page, { setCount: setPage }] = useCounter(1);
  const [, { reset }] = useCounter();
  const [total] = useCounter(10);
  const [steps, { ...stepActions }] = useCounter();
  const [score, { increment: addScore }] = useCounter();

  return null;
}

function Unrelated({ show }: { show: { ok: boolean } }) {
  return show.ok;
}

export default Dialog;
