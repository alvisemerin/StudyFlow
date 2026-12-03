import { useApp } from '../store/app';
import { useTimer } from '../store/timer';
import { useUI } from '../store/ui';

export const ACCENT_HEX: Record<string, string> = {
  tomato: '#E5534B', forest: '#22A06B', ocean: '#2581D6', violet: '#7C5CE6',
};

/** Begin a focus session for a task — shows the intention popup first if enabled. */
export function beginFocus(taskId: string | null) {
  const s = useApp.getState().settings;
  const ui = useUI.getState();
  let t = useTimer.getState();
  // already focusing: just switch task / reopen focus screen
  if (t.status !== 'idle' && t.phase === 'focus') {
    if (taskId && taskId !== t.taskId) t.setTask(taskId);
    if (t.status === 'paused') t.resume();
    if (s.openFocusOnStart) ui.setFocusOpen(true);
    return;
  }
  // on a break: end it and go back to focus
  if (t.phase !== 'focus') {
    useTimer.setState({ phase: 'focus', status: 'idle' });
    useTimer.getState().syncIdle();
  }
  t = useTimer.getState();
  t.setTask(taskId);
  if (s.askIntention) {
    ui.askIntention(taskId);
  } else {
    t.start();
    if (s.openFocusOnStart) ui.setFocusOpen(true);
  }
}
