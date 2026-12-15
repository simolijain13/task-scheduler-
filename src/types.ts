export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskReminder {
  enabled: boolean;
  daysBefore: number; // 0 = due date, 1 = 1 day before, 2 = 2 days before, -1 = daily while active
  time: string;       // HH:mm (e.g. "09:00")
  lastNotifiedDate?: string; // YYYY-MM-DD
}

export interface NotificationSettings {
  enabled: boolean;
  dailyDigestEnabled: boolean;
  dailyDigestTime: string; // HH:mm
  lastDigestDate?: string; // YYYY-MM-DD
}

export interface InAppAlert {
  id: string;
  title: string;
  body: string;
  jobId?: string;
  taskId?: string;
  urgency: 'overdue' | 'today' | 'upcoming' | 'info';
}

export interface Person {
  id: string;
  name: string;
  role: string;
  phone: string;
  notes?: string;
  importedFromJobName?: string;
}

export interface TaskItem {
  id: string;
  work: string;
  description: string;
  personIds: string[];
  location: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  status: TaskStatus;
  subTasks?: SubTask[];
  reminder?: TaskReminder;
  createdAt: string;
}

export interface Job {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  people: Person[];
  tasks: TaskItem[];
}

export type TimelineBucket =
  | 'all'
  | 'overdue'
  | 'today'
  | 'this_week'
  | 'upcoming'
  | 'custom';

export interface FilterState {
  search: string;
  personId: string; // 'all' | 'unassigned' | Person.id
  location: string; // 'all' | location name
  timelineBucket: TimelineBucket;
  dateFrom: string;
  dateTo: string;
  status: 'all' | TaskStatus;
}

export type ViewMode = 'table' | 'timeline';
export type ThemeMode = 'daylight' | 'slate';
