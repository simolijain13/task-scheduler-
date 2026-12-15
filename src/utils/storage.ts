import { Job, ThemeMode } from '../types';

const STORAGE_KEY = 'fieldflow_scheduler_jobs_v2';
const LEGACY_STORAGE_KEY = 'fieldflow_scheduler_jobs_v1';
const ACTIVE_JOB_KEY = 'fieldflow_active_job_v2';
const THEME_KEY = 'fieldflow_theme_v1';

export function loadJobs(): Job[] {
  try {
    // Clear legacy seeded v1 cache if present so first-time launch starts empty
    if (localStorage.getItem(LEGACY_STORAGE_KEY) !== null) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Job[]) : [];
  } catch {
    return [];
  }
}

export function saveJobsLocal(jobs: Job[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  } catch {
    // Ignore quota errors in restricted storage environments
  }
}

export async function fetchSyncedJobs(): Promise<Job[] | null> {
  try {
    const res = await fetch('/api/jobs', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data?.jobs)) {
      return data.jobs as Job[];
    }
    return null;
  } catch {
    return null;
  }
}

export async function pushSyncedJobs(jobs: Job[]): Promise<void> {
  try {
    await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobs }),
    });
  } catch {
    // Fallback to localStorage only when API is unavailable
  }
}

export function loadActiveJobId(jobs: Job[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_JOB_KEY);
    if (saved && jobs.some((j) => j.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return jobs[0]?.id ?? '';
}

export function saveActiveJobId(jobId: string): void {
  try {
    localStorage.setItem(ACTIVE_JOB_KEY, jobId);
  } catch {
    // ignore
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'daylight' || saved === 'slate') return saved;
  } catch {
    // ignore
  }
  return 'daylight';
}

export function saveThemeMode(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}


const NOTIF_SETTINGS_KEY = 'fieldflow_notif_settings_v1';

export const DEFAULT_NOTIFICATION_SETTINGS: import('../types').NotificationSettings = {
  enabled: true,
  dailyDigestEnabled: true,
  dailyDigestTime: '09:00',
};

export function loadNotificationSettings(): import('../types').NotificationSettings {
  try {
    const raw = localStorage.getItem(NOTIF_SETTINGS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

export function saveNotificationSettings(
  settings: import('../types').NotificationSettings
): void {
  try {
    localStorage.setItem(NOTIF_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
