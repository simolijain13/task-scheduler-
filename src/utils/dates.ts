import { TaskItem, TimelineBucket } from '../types';

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysIso(offsetDays: number, base: Date = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  return toIsoDate(d);
}

export function parseIsoDate(iso: string): Date | null {
  if (!iso) return null;
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function formatShortDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatTimelineRange(startDate: string, endDate: string): string {
  if (!startDate && !endDate) return 'No timeline set';
  if (startDate && !endDate) return `From ${formatShortDate(startDate)}`;
  if (!startDate && endDate) return `Due ${formatShortDate(endDate)}`;
  if (startDate === endDate) return formatShortDate(endDate);
  return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
}

export function getEndOfWeekIso(base: Date = new Date()): string {
  const day = base.getDay(); // 0=Sun..6=Sat
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  return addDaysIso(daysUntilSunday, base);
}

export function isTaskOverdue(task: TaskItem, todayIso: string = toIsoDate(new Date())): boolean {
  if (task.status === 'done') return false;
  const target = task.endDate || task.startDate;
  if (!target) return false;
  return target < todayIso;
}

export function matchesTimelineBucket(
  task: TaskItem,
  bucket: TimelineBucket,
  dateFrom: string,
  dateTo: string,
  todayIso: string = toIsoDate(new Date())
): boolean {
  if (bucket === 'all') return true;

  const start = task.startDate || task.endDate;
  const end = task.endDate || task.startDate;
  if (!start && !end) return false;

  if (bucket === 'overdue') {
    return isTaskOverdue(task, todayIso);
  }

  if (bucket === 'today') {
    return start <= todayIso && end >= todayIso;
  }

  if (bucket === 'this_week') {
    const endOfWeek = addDaysIso(7);
    return end >= todayIso && start <= endOfWeek;
  }

  if (bucket === 'upcoming') {
    const afterWeek = addDaysIso(7);
    return end > afterWeek;
  }

  if (bucket === 'custom') {
    if (dateFrom && end < dateFrom) return false;
    if (dateTo && start > dateTo) return false;
    return true;
  }

  return true;
}

export function getTimelineUrgencyLabel(
  task: TaskItem,
  todayIso: string = toIsoDate(new Date())
): { label: string; tone: 'overdue' | 'today' | 'soon' | 'normal' | 'done' } {
  if (task.status === 'done') {
    return { label: 'Completed', tone: 'done' };
  }
  const target = task.endDate || task.startDate;
  if (!target) return { label: 'Unscheduled', tone: 'normal' };
  if (target < todayIso) return { label: 'Overdue', tone: 'overdue' };
  if (target === todayIso) return { label: 'Due Today', tone: 'today' };

  const inThreeDays = addDaysIso(3);
  if (target <= inThreeDays) return { label: 'Due Soon', tone: 'soon' };
  return { label: 'Scheduled', tone: 'normal' };
}
