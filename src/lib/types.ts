export type Priority = 'red' | 'yellow' | 'green' | 'none';
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  note: string;
  projectId: string;
  tags: string[];
  priority: Priority;
  dueDate: string | null; // yyyy-MM-dd
  estPomos: number;
  status: 'todo' | 'done';
  subtasks: SubTask[];
  repeat: Repeat;
  reminder: string | null; // ISO datetime-local "yyyy-MM-ddTHH:mm"
  reminded?: boolean;
  links: string[];
  location?: string;
  createdAt: number;
  completedAt?: number;
  examId?: string;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  kind: 'subject' | 'project';
}

export type SessionKind = 'pomodoro' | 'stopwatch' | 'countdown' | 'manual';

export interface Reflection {
  completed?: 'yes' | 'partly' | 'no';
  energy?: 'low' | 'medium' | 'high';
  quality?: 1 | 2 | 3 | 4;
  distraction?: string;
  note?: string;
  addRevision?: boolean;
}

export interface Session {
  id: string;
  taskId: string | null;
  projectId: string | null;
  start: number;
  end: number;
  plannedMin: number;
  focusMin: number;
  kind: SessionKind;
  status: 'completed' | 'abandoned';
  intention?: string;
  distractions: string[];
  reflection?: Reflection;
}

export interface Flashcard {
  id: string;
  projectId: string | null;
  question: string;
  answer: string;
  interval: number; // days
  due: string; // yyyy-MM-dd
  reps: number;
  lapses: number;
  createdAt: number;
}

export interface Mistake {
  id: string;
  projectId: string | null;
  question: string;
  approach: string;
  type: string;
  reviewDate: string;
  resolved: boolean;
  createdAt: number;
}

export interface Exam {
  id: string;
  title: string;
  projectId: string | null;
  date: string;
  topics: string[];
  createdAt: number;
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  days: Record<string, boolean>;
  createdAt: number;
}

export interface GardenItem {
  id: string;
  type: string;
  x: number;
  y: number;
  placedAtPomos: number;
}

export interface Garden {
  drops: number;
  totalDrops: number;
  land: number;
  inventory: Record<string, number>;
  items: GardenItem[];
}

export interface SoundPreset {
  name: string;
  mix: Record<string, number>;
}

export interface Settings {
  name: string;
  focusMin: number;
  shortMin: number;
  longMin: number;
  longEvery: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  notifications: boolean;
  alarmSound: boolean;
  alarmVolume: number;
  warnBeforeEnd: boolean;
  askIntention: boolean;
  askReflection: boolean;
  openFocusOnStart: boolean;
  miniTimer: boolean;
  dailyGoalMin: number;
  theme: 'light' | 'dark' | 'system';
  accent: 'tomato' | 'forest' | 'ocean' | 'violet';
  tagColors?: Record<string, string>;
  focusBg: string;
  superBgOpacity: number;
  reducedMotion: boolean;
  soundsOnlyDuringFocus: boolean;
  weekStartsOn: 0 | 1;
  mix: Record<string, number>;
  masterVolume: number;
  soundPresets: SoundPreset[];
  season: 'auto' | 'spring' | 'summer' | 'monsoon' | 'autumn' | 'winter';
  countdownMin: number;
}
