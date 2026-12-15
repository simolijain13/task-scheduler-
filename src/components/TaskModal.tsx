import React, { useState } from 'react';
import { Bell, Calendar, Check, ListChecks, MapPin, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import { Job, SubTask, TaskItem, TaskReminder, TaskStatus } from '../types';
import { addDaysIso, toIsoDate } from '../utils/dates';
import { createId } from '../utils/storage';

interface TaskModalProps {
  job: Job;
  existingLocations: string[];
  initialTask?: TaskItem | null;
  onClose: () => void;
  onSave: (task: TaskItem) => void;
  onOpenPeopleManager: () => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  job,
  existingLocations,
  initialTask,
  onClose,
  onSave,
  onOpenPeopleManager,
}) => {
  const today = toIsoDate(new Date());
  const [work, setWork] = useState(initialTask?.work ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [personIds, setPersonIds] = useState<string[]>(initialTask?.personIds ?? []);
  const [location, setLocation] = useState(initialTask?.location ?? '');
  const [startDate, setStartDate] = useState(initialTask?.startDate ?? today);
  const [endDate, setEndDate] = useState(initialTask?.endDate ?? addDaysIso(3));
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? 'todo');
  const [subTasks, setSubTasks] = useState<SubTask[]>(initialTask?.subTasks ?? []);
  const [newSubTask, setNewSubTask] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    initialTask?.reminder?.enabled ?? true
  );
  const [reminderDaysBefore, setReminderDaysBefore] = useState<number>(
    initialTask?.reminder?.daysBefore ?? 0
  );
  const [reminderTime, setReminderTime] = useState<string>(
    initialTask?.reminder?.time ?? '09:00'
  );

  const togglePerson = (personId: string) => {
    setPersonIds((prev) =>
      prev.includes(personId) ? prev.filter((id) => id !== personId) : [...prev, personId]
    );
  };

  const applyTimelineShortcut = (daysOffset: number) => {
    setStartDate(today);
    setEndDate(addDaysIso(daysOffset));
  };

  const handleAddSubTask = () => {
    const trimmed = newSubTask.trim();
    if (!trimmed) return;
    setSubTasks((prev) => [
      ...prev,
      { id: createId('sub'), title: trimmed, done: false },
    ]);
    setNewSubTask('');
  };

  const handleToggleSubTask = (id: string) => {
    setSubTasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    );
  };

  const handleDeleteSubTask = (id: string) => {
    setSubTasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!work.trim()) return;
    const normalizedEnd = endDate && startDate && endDate < startDate ? startDate : endDate;
    const reminder: TaskReminder = {
      enabled: reminderEnabled,
      daysBefore: reminderDaysBefore,
      time: reminderTime || '09:00',
      lastNotifiedDate: initialTask?.reminder?.lastNotifiedDate,
    };
    onSave({
      id: initialTask?.id ?? createId('task'),
      work: work.trim(),
      description: description.trim(),
      personIds,
      location: location.trim() || 'General Site',
      startDate,
      endDate: normalizedEnd,
      status,
      subTasks,
      reminder,
      createdAt: initialTask?.createdAt ?? new Date().toISOString(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {initialTask ? 'Edit Task' : `New Task in “${job.name}”`}
          </h2>
          <button type="button" className="btn btn-icon btn-subtle" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-group">
              <label className="field-label" htmlFor="task-work">
                Work / Task Title *
              </label>
              <input
                id="task-work"
                className="input"
                type="text"
                placeholder="Enter work or task title"
                value={work}
                onChange={(e) => setWork(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="task-desc">
                Work Details (Optional)
              </label>
              <textarea
                id="task-desc"
                className="textarea"
                rows={2}
                placeholder="Enter work details"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="field-group">
              <span className="field-label">
                <ListChecks size={13} /> Sub-tasks ({subTasks.length})
              </span>
              <div className="subtask-panel">
                {subTasks.length > 0 && (
                  <ul className="subtask-list">
                    {subTasks.map((sub) => (
                      <li key={sub.id} className={`subtask-row ${sub.done ? 'done' : ''}`}>
                        <button
                          type="button"
                          className={`subtask-check ${sub.done ? 'checked' : ''}`}
                          onClick={() => handleToggleSubTask(sub.id)}
                          aria-label={`Toggle sub-task ${sub.title}`}
                        >
                          {sub.done && <Check size={11} strokeWidth={3} />}
                        </button>
                        <span
                          className="subtask-title"
                          onClick={() => handleToggleSubTask(sub.id)}
                        >
                          {sub.title}
                        </span>
                        <button
                          type="button"
                          className="btn btn-icon btn-sm btn-danger-ghost subtask-delete"
                          onClick={() => handleDeleteSubTask(sub.id)}
                          aria-label={`Remove sub-task ${sub.title}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="subtask-add-row">
                  <input
                    type="text"
                    className="input subtask-input"
                    placeholder="Enter sub-task"
                    value={newSubTask}
                    onChange={(e) => setNewSubTask(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubTask();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!newSubTask.trim()}
                    onClick={handleAddSubTask}
                  >
                    <Plus size={13} /> Add Sub-task
                  </button>
                </div>
              </div>
            </div>

            <div className="field-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="field-label">
                  <Users size={13} /> People Involved
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-subtle"
                  onClick={onOpenPeopleManager}
                >
                  <UserPlus size={13} /> Add / Import People
                </button>
              </div>
              {job.people.length === 0 ? (
                <div className="info-banner">
                  <span>
                    No people are in <strong>{job.name}</strong> yet. Click “Add / Import People” to
                    add someone or import from another job.
                  </span>
                </div>
              ) : (
                <div className="selectable-chip-grid">
                  {job.people.map((person) => {
                    const active = personIds.includes(person.id);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        className={`select-chip ${active ? 'active' : ''}`}
                        onClick={() => togglePerson(person.id)}
                      >
                        <span>{person.name}</span>
                        <span style={{ opacity: 0.78, fontSize: 12 }}>({person.role})</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="task-location">
                  <MapPin size={13} /> Location
                </label>
                <input
                  id="task-location"
                  className="input"
                  type="text"
                  placeholder="Enter location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
                {existingLocations.length > 0 && (
                  <div className="quick-tags">
                    {existingLocations.slice(0, 6).map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        className="quick-tag"
                        onClick={() => setLocation(loc)}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="task-status">
                  Status
                </label>
                <select
                  id="task-status"
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Completed</option>
                </select>
              </div>
            </div>

            <div className="field-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span className="field-label">
                  <Calendar size={13} /> Timeline
                </span>
                <div className="quick-tags" style={{ marginTop: 0 }}>
                  <button type="button" className="quick-tag" onClick={() => applyTimelineShortcut(0)}>
                    Today
                  </button>
                  <button type="button" className="quick-tag" onClick={() => applyTimelineShortcut(3)}>
                    3 Days
                  </button>
                  <button type="button" className="quick-tag" onClick={() => applyTimelineShortcut(7)}>
                    1 Week
                  </button>
                </div>
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="task-start">
                    Start Date
                  </label>
                  <input
                    id="task-start"
                    className="input"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="task-end">
                    Target / Due Date
                  </label>
                  <input
                    id="task-end"
                    className="input"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">
                <Bell size={13} /> Notification Reminder
              </span>
              <div className="reminder-preview-box" style={{ padding: 12 }}>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={reminderEnabled}
                    onChange={(e) => setReminderEnabled(e.target.checked)}
                  />
                  <span>Notify me when this task is due</span>
                </label>

                {reminderEnabled && (
                  <div className="form-grid-2">
                    <div className="field-group">
                      <label className="field-label" htmlFor="task-rem-when">
                        When
                      </label>
                      <select
                        id="task-rem-when"
                        className="select"
                        value={reminderDaysBefore}
                        onChange={(e) => setReminderDaysBefore(Number(e.target.value))}
                      >
                        <option value={0}>On due date</option>
                        <option value={1}>1 day before due date</option>
                        <option value={2}>2 days before due date</option>
                        <option value={-1}>Daily until completed</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="task-rem-time">
                        At Time
                      </label>
                      <input
                        id="task-rem-time"
                        type="time"
                        className="input"
                        value={reminderTime}
                        onChange={(e) => setReminderTime(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!work.trim()}>
              {initialTask ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
