import { create } from 'zustand';

export type View =
  | { kind: 'home' }
  | { kind: 'list'; filter: string }
  | { kind: 'report' }
  | { kind: 'garden' }
  | { kind: 'revision' }
  | { kind: 'exams' }
  | { kind: 'habits' }
  | { kind: 'settings' };

export interface Toast {
  id: number;
  text: string;
  sub?: string;
  tone?: 'xp' | 'info' | 'badge' | 'warn';
}

interface UIState {
  view: View;
  selectedTaskId: string | null;
  focusOpen: boolean;
  intentionFor: { taskId: string | null } | null;
  reflectionSessionId: string | null;
  soundOpen: boolean;
  soundPlaying: boolean;
  shortcutsOpen: boolean;
  manualEntryOpen: boolean;
  resetDialogOpen: boolean;
  search: string;
  toasts: Toast[];
  setView: (v: View) => void;
  selectTask: (id: string | null) => void;
  setFocusOpen: (o: boolean) => void;
  askIntention: (taskId: string | null) => void;
  closeIntention: () => void;
  setReflection: (id: string | null) => void;
  setSoundOpen: (o: boolean) => void;
  setSoundPlaying: (o: boolean) => void;
  setShortcutsOpen: (o: boolean) => void;
  setManualEntryOpen: (o: boolean) => void;
  setSearch: (s: string) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
}

let toastId = 1;

export const useUI = create<UIState>((set, get) => ({
  view: { kind: 'list', filter: 'today' },
  selectedTaskId: null,
  focusOpen: false,
  intentionFor: null,
  reflectionSessionId: null,
  soundOpen: false,
  soundPlaying: false,
  shortcutsOpen: false,
  manualEntryOpen: false,
  resetDialogOpen: false,
  search: '',
  toasts: [],
  setView: (view) => set({ view }),
  selectTask: (selectedTaskId) => set({ selectedTaskId }),
  setFocusOpen: (focusOpen) => set({ focusOpen }),
  askIntention: (taskId) => set({ intentionFor: { taskId } }),
  closeIntention: () => set({ intentionFor: null }),
  setReflection: (reflectionSessionId) => set({ reflectionSessionId }),
  setSoundOpen: (soundOpen) => set({ soundOpen }),
  setSoundPlaying: (soundPlaying) => set({ soundPlaying }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setManualEntryOpen: (manualEntryOpen) => set({ manualEntryOpen }),
  setSearch: (search) => set({ search }),
  toast: (t) => {
    const id = toastId++;
    set({ toasts: [...get().toasts.slice(-3), { ...t, id }] });
    setTimeout(() => get().dismiss(id), 3800);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}));
