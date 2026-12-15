import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Calendar,
  CheckCircle2,
  MapPin,
  Send,
  Users,
  X,
} from 'lucide-react';
import { NotificationSettings, TaskItem } from '../types';
import { formatTimelineRange } from '../utils/dates';
import {
  BrowserNotifPermission,
  DueReminderEntry,
  sendDeviceNotification,
} from '../utils/notifications';

interface RemindersCenterModalProps {
  settings: NotificationSettings;
  permission: BrowserNotifPermission;
  dueEntries: DueReminderEntry[];
  onClose: () => void;
  onUpdateSettings: (patch: Partial<NotificationSettings>) => void;
  onRequestPermission: () => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  onSelectJob: (jobId: string) => void;
  onRemindPerson: (jobId: string, task: TaskItem) => void;
}

export const RemindersCenterModal: React.FC<RemindersCenterModalProps> = ({
  settings,
  permission,
  dueEntries,
  onClose,
  onUpdateSettings,
  onRequestPermission,
  onSendTestNotification,
  onSelectJob,
  onRemindPerson,
}) => {
  const [testFeedback, setTestFeedback] = useState<string | null>(null);

  const isLocalhostOrHttps =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  const handleTest = async () => {
    await onSendTestNotification();
    setTestFeedback('Notification triggered.');
    setTimeout(() => setTestFeedback(null), 2500);
  };

  const handleNotifyTaskNow = async (entry: DueReminderEntry) => {
    const who =
      entry.assignees.length > 0
        ? entry.assignees.map((p) => p.name).join(', ')
        : 'Unassigned';
    const ok = await sendDeviceNotification(
      `Reminder: ${entry.task.work}`,
      `${entry.job.name} · ${who} · ${entry.task.location} (${formatTimelineRange(
        entry.task.startDate,
        entry.task.endDate
      )})`,
      `manual-${entry.task.id}`
    );
    setTestFeedback(
      ok
        ? `Notification sent for "${entry.task.work}".`
        : 'Allow device notifications above to receive OS pop-ups.'
    );
    setTimeout(() => setTestFeedback(null), 2800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BellRing size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="modal-title">Notification Reminders</h2>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-subtle"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Device Notification Permission & Test */}
          <div className="reminder-preview-box">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div className="roster-row-name">
                  {permission === 'granted' ? (
                    <>
                      <CheckCircle2 size={15} style={{ color: 'var(--success)' }} />
                      <span>Device Notifications Enabled</span>
                    </>
                  ) : permission === 'denied' ? (
                    <>
                      <BellOff size={15} style={{ color: 'var(--danger)' }} />
                      <span>Notifications Blocked in Browser</span>
                    </>
                  ) : (
                    <>
                      <Bell size={15} style={{ color: 'var(--accent)' }} />
                      <span>Enable Phone & Computer Notifications</span>
                    </>
                  )}
                </div>
                <div className="roster-row-sub">
                  {permission === 'granted'
                    ? 'You will receive device pop-up alerts for scheduled task reminders and daily summaries.'
                    : permission === 'denied'
                      ? 'Re-enable notifications from your browser site settings (lock/tune icon in address bar).'
                      : permission === 'unsupported'
                        ? 'This browser does not support system notifications; in-app reminder banners will still appear.'
                        : 'Allow notifications so FieldFlow can alert you on your phone or desktop when tasks are due.'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {permission === 'default' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void onRequestPermission()}
                  >
                    <Bell size={13} /> Enable Notifications
                  </button>
                )}
                <button type="button" className="btn btn-sm" onClick={() => void handleTest()}>
                  <Send size={13} /> Test Alert
                </button>
              </div>
            </div>

            {!isLocalhostOrHttps && (
              <div className="info-banner" style={{ marginTop: 4 }}>
                <span>
                  On mobile browsers over a local HTTP IP, system push permissions require HTTPS.
                  In-app reminder alerts still work here, and full push notifications work on
                  <code> localhost</code> or when hosted over HTTPS.
                </span>
              </div>
            )}

            {testFeedback && (
              <div style={{ fontSize: 12.5, color: 'var(--accent-text)', fontWeight: 500 }}>
                {testFeedback}
              </div>
            )}
          </div>

          {/* Schedule Preferences */}
          <div className="reminder-preview-box">
            <div className="field-label">Reminder Schedule</div>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(e) => onUpdateSettings({ enabled: e.target.checked })}
              />
              <span>Enable task notification reminders</span>
            </label>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={settings.dailyDigestEnabled}
                  disabled={!settings.enabled}
                  onChange={(e) =>
                    onUpdateSettings({ dailyDigestEnabled: e.target.checked })
                  }
                />
                <span>Daily summary for tasks due today or overdue</span>
              </label>
              <input
                type="time"
                className="input"
                style={{ width: 'auto' }}
                value={settings.dailyDigestTime}
                disabled={!settings.enabled || !settings.dailyDigestEnabled}
                onChange={(e) => onUpdateSettings({ dailyDigestTime: e.target.value })}
                aria-label="Daily reminder time"
              />
            </div>
          </div>

          {/* Active Due / Overdue Feed */}
          <div className="field-group">
            <span className="field-label">
              Due, Overdue & Active Reminders ({dueEntries.length})
            </span>
            {dueEntries.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 16px' }}>
                <p>No overdue or due tasks right now. You are all caught up.</p>
              </div>
            ) : (
              <div className="people-roster-list">
                {dueEntries.map((entry) => (
                  <div key={entry.task.id} className="roster-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div className="roster-row-info" style={{ flex: 1, minWidth: 210 }}>
                      <div className="roster-row-name">
                        <span>{entry.task.work}</span>
                        <span className={`urgency-pill urgency-${entry.urgency}`}>
                          {entry.urgency === 'overdue'
                            ? 'Overdue'
                            : entry.urgency === 'today'
                              ? 'Active Today'
                              : 'Upcoming'}
                        </span>
                      </div>
                      <div className="roster-row-sub" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                        <span>{entry.job.name}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Users size={11} />
                          {entry.assignees.length > 0
                            ? entry.assignees.map((p) => p.name).join(', ')
                            : 'Unassigned'}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={11} /> {entry.task.location}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={11} />{' '}
                          {formatTimelineRange(entry.task.startDate, entry.task.endDate)}
                        </span>
                      </div>
                    </div>

                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-subtle"
                        onClick={() => void handleNotifyTaskNow(entry)}
                      >
                        <Bell size={12} /> Notify
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onRemindPerson(entry.job.id, entry.task)}
                      >
                        WhatsApp / SMS
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          onSelectJob(entry.job.id);
                          onClose();
                        }}
                      >
                        Open Job
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
