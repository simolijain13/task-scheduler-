import { InAppAlert, Job, NotificationSettings, Person, TaskItem } from '../types';
import { addDaysIso, formatTimelineRange, isTaskOverdue, toIsoDate } from './dates';

export type BrowserNotifPermission = NotificationPermission | 'unsupported';

export function getNotificationPermission(): BrowserNotifPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function registerAppServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

export async function requestDeviceNotificationPermission(): Promise<BrowserNotifPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function sendDeviceNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
          tag,
          data: { url: '/' },
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

export function getCurrentHm(now: Date = new Date()): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export interface DueReminderEntry {
  job: Job;
  task: TaskItem;
  assignees: Person[];
  urgency: 'overdue' | 'today' | 'upcoming';
}

export function collectDueReminders(jobs: Job[], todayIso: string = toIsoDate(new Date())): DueReminderEntry[] {
  const entries: DueReminderEntry[] = [];

  for (const job of jobs) {
    const peopleMap = new Map(job.people.map((p) => [p.id, p]));
    for (const task of job.tasks) {
      if (task.status === 'done') continue;
      const target = task.endDate || task.startDate;
      if (!target) continue;

      const assignees = task.personIds
        .map((id) => peopleMap.get(id))
        .filter((p): p is Person => Boolean(p));

      if (isTaskOverdue(task, todayIso)) {
        entries.push({ job, task, assignees, urgency: 'overdue' });
        continue;
      }

      if (target === todayIso || (task.startDate && task.startDate <= todayIso && target >= todayIso)) {
        entries.push({ job, task, assignees, urgency: 'today' });
        continue;
      }

      const reminder = task.reminder;
      if (reminder?.enabled) {
        if (reminder.daysBefore === -1) {
          entries.push({ job, task, assignees, urgency: 'upcoming' });
        } else {
          const triggerIso = addDaysIso(-Math.max(0, reminder.daysBefore), new Date(target + 'T00:00:00'));
          if (triggerIso <= todayIso) {
            entries.push({ job, task, assignees, urgency: 'upcoming' });
          }
        }
      }
    }
  }

  const rank: Record<DueReminderEntry['urgency'], number> = {
    overdue: 0,
    today: 1,
    upcoming: 2,
  };
  return entries.sort((a, b) => rank[a.urgency] - rank[b.urgency]);
}

export function evaluateScheduledAlerts(
  jobs: Job[],
  settings: NotificationSettings,
  now: Date = new Date()
): {
  taskAlerts: { jobId: string; taskId: string; alert: InAppAlert }[];
  digestAlert: InAppAlert | null;
  todayIso: string;
} {
  const todayIso = toIsoDate(now);
  const currentHm = getCurrentHm(now);
  const taskAlerts: { jobId: string; taskId: string; alert: InAppAlert }[] = [];

  if (!settings.enabled) {
    return { taskAlerts, digestAlert: null, todayIso };
  }

  const dueEntries = collectDueReminders(jobs, todayIso);

  for (const entry of dueEntries) {
    const { job, task, assignees, urgency } = entry;
    const rem = task.reminder;
    if (!rem?.enabled) continue;
    if (rem.lastNotifiedDate === todayIso) continue;
    if (currentHm < (rem.time || '09:00')) continue;

    const who = assignees.length > 0 ? assignees.map((p) => p.name).join(', ') : 'Unassigned';
    const prefix = urgency === 'overdue' ? 'Overdue' : urgency === 'today' ? 'Due Today' : 'Upcoming';

    taskAlerts.push({
      jobId: job.id,
      taskId: task.id,
      alert: {
        id: `alert-${task.id}-${todayIso}`,
        title: `${prefix}: ${task.work}`,
        body: `${job.name} · ${who} · ${task.location} (${formatTimelineRange(
          task.startDate,
          task.endDate
        )})`,
        jobId: job.id,
        taskId: task.id,
        urgency,
      },
    });
  }

  let digestAlert: InAppAlert | null = null;
  if (
    settings.dailyDigestEnabled &&
    settings.lastDigestDate !== todayIso &&
    currentHm >= (settings.dailyDigestTime || '09:00')
  ) {
    const overdueCount = dueEntries.filter((e) => e.urgency === 'overdue').length;
    const todayCount = dueEntries.filter((e) => e.urgency === 'today').length;
    if (overdueCount > 0 || todayCount > 0) {
      const parts: string[] = [];
      if (todayCount > 0) parts.push(`${todayCount} active/due today`);
      if (overdueCount > 0) parts.push(`${overdueCount} overdue`);
      digestAlert = {
        id: `digest-${todayIso}`,
        title: 'FieldFlow Daily Task Summary',
        body: `You have ${parts.join(' and ')} across your jobs.`,
        urgency: overdueCount > 0 ? 'overdue' : 'today',
      };
    }
  }

  return { taskAlerts, digestAlert, todayIso };
}
