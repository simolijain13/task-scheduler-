import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Briefcase,
  ClipboardList,
  Download,
  FolderPlus,
  Moon,
  Plus,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { FilterBar } from './components/FilterBar';
import { NewJobModal } from './components/NewJobModal';
import { PeopleManagerModal } from './components/PeopleManagerModal';
import { ReminderPreviewModal } from './components/ReminderPreviewModal';
import { RemindersCenterModal } from './components/RemindersCenterModal';
import { TaskModal } from './components/TaskModal';
import { TaskTable } from './components/TaskTable';
import { TimelineView } from './components/TimelineView';
import {
  FilterState,
  InAppAlert,
  Job,
  NotificationSettings,
  Person,
  TaskItem,
  TaskStatus,
  ThemeMode,
  ViewMode,
} from './types';
import { isTaskOverdue, matchesTimelineBucket, toIsoDate } from './utils/dates';
import {
  BrowserNotifPermission,
  collectDueReminders,
  evaluateScheduledAlerts,
  getNotificationPermission,
  requestDeviceNotificationPermission,
  sendDeviceNotification,
} from './utils/notifications';
import {
  createId,
  fetchSyncedJobs,
  loadActiveJobId,
  loadJobs,
  loadNotificationSettings,
  loadThemeMode,
  pushSyncedJobs,
  saveActiveJobId,
  saveJobsLocal,
  saveNotificationSettings,
  saveThemeMode,
} from './utils/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INITIAL_FILTERS: FilterState = {
  search: '',
  personId: 'all',
  location: 'all',
  timelineBucket: 'all',
  dateFrom: '',
  dateTo: '',
  status: 'all',
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo',
};

export function App() {
  const [jobs, setJobs] = useState<Job[]>(() => loadJobs());
  const [activeJobId, setActiveJobId] = useState<string>(() => loadActiveJobId(loadJobs()));
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  const [showNewJobModal, setShowNewJobModal] = useState(false);
  const [showPeopleModal, setShowPeopleModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [reminderTaskContext, setReminderTaskContext] = useState<{
    job: Job;
    task: TaskItem;
  } | null>(null);

  // PWA Install & Notifications state
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledStandalone, setIsInstalledStandalone] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true)
  );
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(() =>
    loadNotificationSettings()
  );
  const [notifPermission, setNotifPermission] = useState<BrowserNotifPermission>(() =>
    getNotificationPermission()
  );
  const [showRemindersModal, setShowRemindersModal] = useState(false);
  const [inAppAlerts, setInAppAlerts] = useState<InAppAlert[]>([]);

  const importFileRef = useRef<HTMLInputElement | null>(null);
  const jobsRef = useRef<Job[]>(jobs);
  const notifSettingsRef = useRef<NotificationSettings>(notifSettings);

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  useEffect(() => {
    notifSettingsRef.current = notifSettings;
    saveNotificationSettings(notifSettings);
  }, [notifSettings]);

  const commitJobs = useCallback((updater: Job[] | ((prev: Job[]) => Job[])) => {
    setJobs((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveJobsLocal(next);
      void pushSyncedJobs(next);
      return next;
    });
  }, []);

  // Capture browser PWA install prompt
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsInstalledStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Hydrate from shared local server file on load and tab focus (phone <-> PC sync)
  useEffect(() => {
    let active = true;
    const syncFromServer = async () => {
      const serverJobs = await fetchSyncedJobs();
      if (!active) return;
      if (serverJobs !== null) {
        setJobs(serverJobs);
        saveJobsLocal(serverJobs);
        setActiveJobId((current) =>
          serverJobs.some((j) => j.id === current) ? current : (serverJobs[0]?.id ?? '')
        );
      } else {
        const localJobs = loadJobs();
        if (localJobs.length > 0) {
          await pushSyncedJobs(localJobs);
        }
      }
    };
    void syncFromServer();

    window.addEventListener('focus', syncFromServer);
    return () => {
      active = false;
      window.removeEventListener('focus', syncFromServer);
    };
  }, []);

  // Scheduled notification & in-app reminder engine
  const runReminderCheck = useCallback(async () => {
    const currentJobs = jobsRef.current;
    const currentSettings = notifSettingsRef.current;
    if (currentJobs.length === 0 || !currentSettings.enabled) return;

    const { taskAlerts, digestAlert, todayIso } = evaluateScheduledAlerts(
      currentJobs,
      currentSettings
    );
    if (taskAlerts.length === 0 && !digestAlert) return;

    const newToasts: InAppAlert[] = [];

    if (digestAlert) {
      await sendDeviceNotification(digestAlert.title, digestAlert.body, digestAlert.id);
      newToasts.push(digestAlert);
      setNotifSettings((prev) => ({ ...prev, lastDigestDate: todayIso }));
    }

    if (taskAlerts.length > 0) {
      for (const item of taskAlerts) {
        await sendDeviceNotification(item.alert.title, item.alert.body, item.alert.id);
        newToasts.push(item.alert);
      }
      const notifiedIds = new Set(taskAlerts.map((a) => a.taskId));
      commitJobs((prev) =>
        prev.map((job) => ({
          ...job,
          tasks: job.tasks.map((task) =>
            notifiedIds.has(task.id) && task.reminder
              ? { ...task, reminder: { ...task.reminder, lastNotifiedDate: todayIso } }
              : task
          ),
        }))
      );
    }

    if (newToasts.length > 0) {
      setInAppAlerts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const unique = newToasts.filter((a) => !existingIds.has(a.id));
        return [...unique, ...prev].slice(0, 4);
      });
    }
  }, [commitJobs]);

  useEffect(() => {
    const startupTimer = setTimeout(() => {
      void runReminderCheck();
    }, 1200);
    const interval = setInterval(() => {
      void runReminderCheck();
    }, 30_000);
    return () => {
      clearTimeout(startupTimer);
      clearInterval(interval);
    };
  }, [runReminderCheck, jobs.length]);

  useEffect(() => {
    saveActiveJobId(activeJobId);
  }, [activeJobId]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveThemeMode(theme);
  }, [theme]);

  const activeJob = useMemo(
    () => jobs.find((j) => j.id === activeJobId) ?? jobs[0] ?? null,
    [jobs, activeJobId]
  );

  const otherJobs = useMemo(
    () => jobs.filter((j) => j.id !== activeJob?.id),
    [jobs, activeJob]
  );

  const peopleById = useMemo(() => {
    const map = new Map<string, Person>();
    if (activeJob) {
      for (const p of activeJob.people) {
        map.set(p.id, p);
      }
    }
    return map;
  }, [activeJob]);

  const uniqueLocations = useMemo(() => {
    if (!activeJob) return [];
    const set = new Set<string>();
    for (const task of activeJob.tasks) {
      if (task.location.trim()) set.add(task.location.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [activeJob]);

  const taskCountsByPerson = useMemo(() => {
    const counts = new Map<string, number>();
    if (!activeJob) return counts;
    for (const task of activeJob.tasks) {
      for (const pid of task.personIds) {
        counts.set(pid, (counts.get(pid) ?? 0) + 1);
      }
    }
    return counts;
  }, [activeJob]);

  const dueEntries = useMemo(() => collectDueReminders(jobs), [jobs]);

  const filteredTasks = useMemo(() => {
    if (!activeJob) return [];
    const query = filters.search.trim().toLowerCase();

    return activeJob.tasks.filter((task) => {
      if (query) {
        const subText = (task.subTasks ?? []).map((s) => s.title).join(' ');
        const hay = `${task.work} ${task.description} ${task.location} ${subText}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      if (filters.personId === 'unassigned') {
        if (task.personIds.length > 0) return false;
      } else if (filters.personId !== 'all') {
        if (!task.personIds.includes(filters.personId)) return false;
      }

      if (filters.location !== 'all') {
        if (task.location !== filters.location) return false;
      }

      if (filters.status !== 'all') {
        if (task.status !== filters.status) return false;
      }

      if (
        !matchesTimelineBucket(
          task,
          filters.timelineBucket,
          filters.dateFrom,
          filters.dateTo
        )
      ) {
        return false;
      }

      return true;
    });
  }, [activeJob, filters]);

  const stats = useMemo(() => {
    if (!activeJob) return { total: 0, inProgress: 0, done: 0, urgent: 0 };
    const today = toIsoDate(new Date());
    let inProgress = 0;
    let done = 0;
    let urgent = 0;
    for (const t of activeJob.tasks) {
      if (t.status === 'in_progress') inProgress += 1;
      if (t.status === 'done') done += 1;
      if (isTaskOverdue(t, today) || (t.status !== 'done' && t.endDate === today)) {
        urgent += 1;
      }
    }
    return {
      total: activeJob.tasks.length,
      inProgress,
      done,
      urgent,
    };
  }, [activeJob]);

  const updateActiveJob = (updater: (job: Job) => Job) => {
    if (!activeJob) return;
    commitJobs((prev) => prev.map((j) => (j.id === activeJob.id ? updater(j) : j)));
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const handleRequestPermission = async () => {
    const result = await requestDeviceNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      await sendDeviceNotification(
        'FieldFlow Notifications Enabled',
        'You will receive task reminder alerts on this device.',
        'fieldflow-enabled'
      );
    }
  };

  const handleSendTestNotification = async () => {
    const title = 'FieldFlow Reminder Test';
    const body =
      dueEntries.length > 0
        ? `You have ${dueEntries.length} active or due reminder item(s) across your jobs.`
        : 'Notifications are working! Task reminders will appear like this.';

    const sentOs = await sendDeviceNotification(title, body, `test-${Date.now()}`);
    if (!sentOs) {
      setInAppAlerts((prev) => [
        {
          id: `test-${Date.now()}`,
          title,
          body,
          urgency: 'info',
        },
        ...prev.slice(0, 3),
      ]);
    }
  };

  const handleSelectJob = (jobId: string) => {
    setActiveJobId(jobId);
    setFilters(INITIAL_FILTERS);
  };

  const handleCreateJob = (name: string, description: string) => {
    const newJob: Job = {
      id: createId('job'),
      name,
      description,
      createdAt: new Date().toISOString(),
      people: [],
      tasks: [],
    };
    commitJobs((prev) => [newJob, ...prev]);
    setActiveJobId(newJob.id);
    setFilters(INITIAL_FILTERS);
    setShowNewJobModal(false);
  };

  const handleDeleteJob = (jobId: string) => {
    const target = jobs.find((j) => j.id === jobId);
    if (!target) return;
    if (!window.confirm(`Delete job "${target.name}" and all its tasks?`)) return;
    const remaining = jobs.filter((j) => j.id !== jobId);
    commitJobs(remaining);
    if (activeJobId === jobId) {
      setActiveJobId(remaining[0]?.id ?? '');
      setFilters(INITIAL_FILTERS);
    }
  };

  const handleAddPerson = (person: Person) => {
    updateActiveJob((job) => ({
      ...job,
      people: [...job.people, person],
    }));
  };

  const handleImportPeople = (imported: Person[]) => {
    updateActiveJob((job) => ({
      ...job,
      people: [...job.people, ...imported],
    }));
  };

  const handleRemovePerson = (personId: string) => {
    updateActiveJob((job) => ({
      ...job,
      people: job.people.filter((p) => p.id !== personId),
      tasks: job.tasks.map((t) => ({
        ...t,
        personIds: t.personIds.filter((id) => id !== personId),
      })),
    }));
    if (filters.personId === personId) {
      setFilters((f) => ({ ...f, personId: 'all' }));
    }
  };

  const handleSaveTask = (task: TaskItem) => {
    updateActiveJob((job) => {
      const exists = job.tasks.some((t) => t.id === task.id);
      return {
        ...job,
        tasks: exists
          ? job.tasks.map((t) => (t.id === task.id ? task : t))
          : [task, ...job.tasks],
      };
    });
    setShowTaskModal(false);
    setEditingTask(null);
  };

  const handleToggleStatus = (task: TaskItem) => {
    updateActiveJob((job) => ({
      ...job,
      tasks: job.tasks.map((t) =>
        t.id === task.id ? { ...t, status: NEXT_STATUS[t.status] } : t
      ),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    updateActiveJob((job) => ({
      ...job,
      tasks: job.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleAddSubTask = (taskId: string, title: string) => {
    updateActiveJob((job) => ({
      ...job,
      tasks: job.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subTasks: [
                ...(t.subTasks ?? []),
                { id: createId('sub'), title, done: false },
              ],
            }
          : t
      ),
    }));
  };

  const handleToggleSubTask = (taskId: string, subTaskId: string) => {
    updateActiveJob((job) => ({
      ...job,
      tasks: job.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subTasks: (t.subTasks ?? []).map((s) =>
                s.id === subTaskId ? { ...s, done: !s.done } : s
              ),
            }
          : t
      ),
    }));
  };

  const handleDeleteSubTask = (taskId: string, subTaskId: string) => {
    updateActiveJob((job) => ({
      ...job,
      tasks: job.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subTasks: (t.subTasks ?? []).filter((s) => s.id !== subTaskId),
            }
          : t
      ),
    }));
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(jobs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fieldflow-jobs-${toIsoDate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          commitJobs(parsed);
          setActiveJobId(parsed[0]?.id ?? '');
          setFilters(INITIAL_FILTERS);
        }
      } catch {
        window.alert('Could not import backup: invalid JSON format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearAll = () => {
    if (jobs.length === 0) return;
    if (!window.confirm('Clear all saved jobs, people, and tasks?')) return;
    commitJobs([]);
    setActiveJobId('');
    setFilters(INITIAL_FILTERS);
  };

  const reminderAssignees = useMemo(() => {
    if (!reminderTaskContext) return [];
    const map = new Map(reminderTaskContext.job.people.map((p) => [p.id, p]));
    return reminderTaskContext.task.personIds
      .map((id) => map.get(id))
      .filter((p): p is Person => Boolean(p));
  }, [reminderTaskContext]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-title-wrap">
            <div className="brand-mark">
              <ClipboardList size={18} />
            </div>
            <div>
              <h1 className="brand-name">FieldFlow</h1>
              <p className="brand-subtitle">Job & Task Scheduler</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-icon btn-subtle"
              style={{ position: 'relative' }}
              onClick={() => setShowRemindersModal(true)}
              title="Notification Reminders"
              aria-label="Notification Reminders"
            >
              <BellRing size={15} />
              {dueEntries.length > 0 && (
                <span className="notif-dot">{dueEntries.length}</span>
              )}
            </button>
            <button
              type="button"
              className="btn btn-icon btn-subtle"
              onClick={() => setTheme((t) => (t === 'daylight' ? 'slate' : 'daylight'))}
              title={
                theme === 'daylight' ? 'Switch to Soft Slate Dark' : 'Switch to Calm Daylight'
              }
              aria-label="Toggle color theme"
            >
              {theme === 'daylight' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </div>
        </div>

        {installPrompt && !isInstalledStandalone && (
          <button
            type="button"
            className="btn install-app-btn"
            onClick={() => void handleInstallApp()}
          >
            <Smartphone size={15} /> Install FieldFlow App
          </button>
        )}

        <div>
          <div className="sidebar-section-header">
            <span className="sidebar-section-label">Jobs ({jobs.length})</span>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setShowNewJobModal(true)}
            >
              <FolderPlus size={13} /> New Job
            </button>
          </div>

          {jobs.length === 0 ? (
            <div className="isolation-note">
              No jobs created yet. Tap <strong>New Job</strong> to begin.
            </div>
          ) : (
            <div className="job-list">
              {jobs.map((job) => {
                const isActive = job.id === activeJob?.id;
                return (
                  <div
                    key={job.id}
                    role="button"
                    tabIndex={0}
                    className={`job-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectJob(job.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') handleSelectJob(job.id);
                    }}
                  >
                    <div className="job-item-top">
                      <span className="job-item-name">
                        <Briefcase
                          size={13}
                          style={{ verticalAlign: '-2px', marginRight: 6, opacity: 0.75 }}
                        />
                        {job.name}
                      </span>
                      <button
                        type="button"
                        className="btn btn-icon btn-sm btn-danger-ghost"
                        style={{ width: 24, height: 24, padding: 0 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteJob(job.id);
                        }}
                        title={`Delete ${job.name}`}
                        aria-label={`Delete ${job.name}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div className="job-item-meta">
                      <span>{job.tasks.length} tasks</span>
                      <span>·</span>
                      <span>{job.people.length} people</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="isolation-note">
            Every job is an isolated workspace. New jobs start empty with no people carried over —
            import only the people you choose.
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleExportBackup}
              disabled={jobs.length === 0}
            >
              <Download size={12} /> Export
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => importFileRef.current?.click()}
            >
              <Upload size={12} /> Import
            </button>
            {jobs.length > 0 && (
              <button type="button" className="btn btn-sm btn-subtle" onClick={handleClearAll}>
                Clear All
              </button>
            )}
            <input
              ref={importFileRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportBackup}
            />
          </div>
        </div>
      </aside>

      <main className="main-area">
        {!activeJob ? (
          <div className="empty-state" style={{ marginTop: 24 }}>
            <Briefcase size={34} style={{ color: 'var(--accent)' }} />
            <h3>Start by creating your first job</h3>
            <p>
              Create a job, add your team members, and schedule your work. All changes are saved
              automatically for your next visit.
            </p>
            <div style={{ display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowNewJobModal(true)}
              >
                <FolderPlus size={16} /> Create First Job
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setShowRemindersModal(true)}
              >
                <BellRing size={16} /> Notification Settings
              </button>
            </div>
          </div>
        ) : (
          <>
            <header className="job-header">
              <div>
                <div className="job-title-row">
                  <h2 className="job-title">{activeJob.name}</h2>
                  <span className="chip-count">{activeJob.people.length} team members</span>
                </div>
                {activeJob.description && (
                  <p className="job-description">{activeJob.description}</p>
                )}
              </div>

              <div className="header-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowRemindersModal(true)}
                >
                  <BellRing size={15} />
                  <span>Reminders</span>
                  {dueEntries.length > 0 && (
                    <span className="chip-count">{dueEntries.length}</span>
                  )}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowPeopleModal(true)}
                >
                  <Users size={15} /> People ({activeJob.people.length})
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingTask(null);
                    setShowTaskModal(true);
                  }}
                >
                  <Plus size={15} /> Add Task
                </button>
              </div>
            </header>

            <section className="stats-grid" aria-label="Job summary">
              <div className="stat-card">
                <span className="stat-label">Total Work Items</span>
                <span className="stat-value">{stats.total}</span>
                <span className="stat-sub">Across {uniqueLocations.length} locations</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">In Progress</span>
                <span className="stat-value">{stats.inProgress}</span>
                <span className="stat-sub">Currently active</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Due Today / Overdue</span>
                <span
                  className="stat-value"
                  style={{ color: stats.urgent > 0 ? 'var(--warning)' : undefined }}
                >
                  {stats.urgent}
                </span>
                <span className="stat-sub">Needs attention</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Completed</span>
                <span className="stat-value" style={{ color: 'var(--success)' }}>
                  {stats.done}
                </span>
                <span className="stat-sub">Finished work</span>
              </div>
            </section>

            <section className="people-strip" aria-label="Quick filter by person">
              <div className="people-pills">
                <span className="strip-label">Filter by Person:</span>
                <button
                  type="button"
                  className={`person-chip ${filters.personId === 'all' ? 'selected' : ''}`}
                  onClick={() => setFilters((f) => ({ ...f, personId: 'all' }))}
                >
                  All
                  <span className="chip-count">{activeJob.tasks.length}</span>
                </button>
                {activeJob.people.map((person) => {
                  const selected = filters.personId === person.id;
                  const count = taskCountsByPerson.get(person.id) ?? 0;
                  return (
                    <button
                      key={person.id}
                      type="button"
                      className={`person-chip ${selected ? 'selected' : ''}`}
                      onClick={() =>
                        setFilters((f) => ({
                          ...f,
                          personId: selected ? 'all' : person.id,
                        }))
                      }
                    >
                      <span>{person.name}</span>
                      <span className="person-chip-role">({person.role})</span>
                      <span className="chip-count">{count}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="btn btn-sm btn-subtle"
                onClick={() => setShowPeopleModal(true)}
              >
                <UserPlus size={13} /> Add / Import People
              </button>
            </section>

            <FilterBar
              filters={filters}
              people={activeJob.people}
              locations={uniqueLocations}
              totalCount={activeJob.tasks.length}
              filteredCount={filteredTasks.length}
              viewMode={viewMode}
              onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
              onChangeViewMode={setViewMode}
            />

            {activeJob.tasks.length === 0 ? (
              <div className="empty-state">
                <ClipboardList size={30} style={{ color: 'var(--text-muted)' }} />
                <h3>“{activeJob.name}” is a fresh start</h3>
                <p>
                  No people or tasks have been carried over from other jobs. Start by adding people
                  for this job (or importing from another job), then schedule your first task.
                </p>
                <div
                  style={{
                    display: 'flex',
                    gap: 10,
                    marginTop: 6,
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                  }}
                >
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setShowPeopleModal(true)}
                  >
                    <UserPlus size={15} /> Add or Import People
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setEditingTask(null);
                      setShowTaskModal(true);
                    }}
                  >
                    <Plus size={15} /> Add First Task
                  </button>
                </div>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state">
                <h3>No tasks match these filters</h3>
                <p>
                  Try clearing one or more filters (person, location, timeline, or search text) to
                  see your scheduled work again.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                >
                  Clear All Filters
                </button>
              </div>
            ) : viewMode === 'table' ? (
              <TaskTable
                tasks={filteredTasks}
                peopleById={peopleById}
                onToggleStatus={handleToggleStatus}
                onEditTask={(task) => {
                  setEditingTask(task);
                  setShowTaskModal(true);
                }}
                onDeleteTask={handleDeleteTask}
                onRemindTask={(task) =>
                  setReminderTaskContext({ job: activeJob, task })
                }
                onFilterByPerson={(personId) =>
                  setFilters((f) => ({
                    ...f,
                    personId: f.personId === personId ? 'all' : personId,
                  }))
                }
                onFilterByLocation={(location) =>
                  setFilters((f) => ({
                    ...f,
                    location: f.location === location ? 'all' : location,
                  }))
                }
                onAddSubTask={handleAddSubTask}
                onToggleSubTask={handleToggleSubTask}
                onDeleteSubTask={handleDeleteSubTask}
              />
            ) : (
              <TimelineView
                tasks={filteredTasks}
                peopleById={peopleById}
                onToggleStatus={handleToggleStatus}
                onEditTask={(task) => {
                  setEditingTask(task);
                  setShowTaskModal(true);
                }}
                onRemindTask={(task) =>
                  setReminderTaskContext({ job: activeJob, task })
                }
                onAddSubTask={handleAddSubTask}
                onToggleSubTask={handleToggleSubTask}
                onDeleteSubTask={handleDeleteSubTask}
              />
            )}
          </>
        )}
      </main>

      {/* In-App Reminder Alerts Toast Stack */}
      {inAppAlerts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {inAppAlerts.map((alert) => (
            <div key={alert.id} className={`toast-card toast-${alert.urgency}`}>
              <div className="toast-content">
                <div className="toast-title">
                  <BellRing size={14} />
                  <span>{alert.title}</span>
                </div>
                <div className="toast-body">{alert.body}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {alert.jobId && (
                  <button
                    type="button"
                    className="btn btn-sm btn-subtle"
                    onClick={() => {
                      handleSelectJob(alert.jobId!);
                      setInAppAlerts((prev) => prev.filter((a) => a.id !== alert.id));
                    }}
                  >
                    Open
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-icon btn-sm btn-subtle"
                  onClick={() =>
                    setInAppAlerts((prev) => prev.filter((a) => a.id !== alert.id))
                  }
                  aria-label="Dismiss reminder"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showNewJobModal && (
        <NewJobModal
          onClose={() => setShowNewJobModal(false)}
          onCreate={handleCreateJob}
        />
      )}

      {showPeopleModal && activeJob && (
        <PeopleManagerModal
          currentJob={activeJob}
          otherJobs={otherJobs}
          onClose={() => setShowPeopleModal(false)}
          onAddPerson={handleAddPerson}
          onImportPeople={handleImportPeople}
          onRemovePerson={handleRemovePerson}
        />
      )}

      {showTaskModal && activeJob && (
        <TaskModal
          job={activeJob}
          existingLocations={uniqueLocations}
          initialTask={editingTask}
          onClose={() => {
            setShowTaskModal(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
          onOpenPeopleManager={() => setShowPeopleModal(true)}
        />
      )}

      {reminderTaskContext && (
        <ReminderPreviewModal
          job={reminderTaskContext.job}
          task={reminderTaskContext.task}
          assignees={reminderAssignees}
          onClose={() => setReminderTaskContext(null)}
        />
      )}

      {showRemindersModal && (
        <RemindersCenterModal
          settings={notifSettings}
          permission={notifPermission}
          dueEntries={dueEntries}
          onClose={() => setShowRemindersModal(false)}
          onUpdateSettings={(patch) =>
            setNotifSettings((prev) => ({ ...prev, ...patch }))
          }
          onRequestPermission={handleRequestPermission}
          onSendTestNotification={handleSendTestNotification}
          onSelectJob={handleSelectJob}
          onRemindPerson={(jobId, task) => {
            const job = jobs.find((j) => j.id === jobId);
            if (job) setReminderTaskContext({ job, task });
          }}
        />
      )}
    </div>
  );
}

export default App;
