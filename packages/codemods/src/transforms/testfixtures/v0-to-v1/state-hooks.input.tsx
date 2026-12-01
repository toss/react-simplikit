import { useBooleanState, useCounter, useStorageState } from 'react-simplikit';

export function Dialog() {
  const [isOpen, setTrue, setFalse, toggle] = useBooleanState(false);
  const [isLoading, startLoading, stopLoading] = useBooleanState();
  const [isExpanded, , , toggleExpanded] = useBooleanState(true);
  const [isChecked] = useBooleanState();
  const [, openMenu] = useBooleanState();
  const [isPinned, { setTrue: pin }] = useBooleanState();
  const [isMuted, muted] = useBooleanState();
  muted.toggle();
  const [isLocked, lockActions] = useBooleanState();
  const { toggle: toggleLock } = lockActions;
  const [isOn, switchActions] = useBooleanState();
  switchActions['toggle']();
  const [isShown, show] = useBooleanState();
  const [isVisible, reveal] = useBooleanState();
  const onReveal = reveal;
  const [isBusy, startBusy] = useBooleanState();
  startBusy.call(null);
  const [isDirty, markDirty] = useBooleanState();
  items.map(markDirty => markDirty.toggle);
  const [draft, saveDraft] = useStorageState('draft');
  const save = saveDraft;

  const [token, setToken, refreshToken] = useStorageState<string>('token');
  const [theme, setValue] = useStorageState('theme', { defaultValue: 'light' });
  const [locale, , refresh] = useStorageState('locale');

  const { count, increment, decrement } = useCounter(0, { min: 0 });
  const { count: page, setCount: setPage } = useCounter(1);
  const { reset } = useCounter();
  const { count: total } = useCounter(10);
  const { count: steps, ...stepActions } = useCounter();
  const [score, { increment: addScore }] = useCounter();

  return null;
}

function Unrelated({ show }: { show: { ok: boolean } }) {
  return show.ok;
}

export default Dialog;
