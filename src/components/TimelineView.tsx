import React, { useState } from 'react';
import { Bell, Calendar, Edit3, MapPin, Users } from 'lucide-react';
import { Person, TaskItem, TaskStatus } from '../types';
import {
  addDaysIso,
  formatTimelineRange,
  getTimelineUrgencyLabel,
  toIsoDate,
} from '../utils/dates';
import { SubTaskBadge, SubTaskPanel } from './SubTaskList';

interface TimelineViewProps {
  tasks: TaskItem[];
  peopleById: Map<string, Person>;
  onToggleStatus: (task: TaskItem) => void;
  onEditTask: (task: TaskItem) => void;
  onRemindTask: (task: TaskItem) => void;
  onAddSubTask: (taskId: string, title: string) => void;
  onToggleSubTask: (taskId: string, subTaskId: string) => void;
  onDeleteSubTask: (taskId: string, subTaskId: string) => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Completed',
};

export const TimelineView: React.FC<TimelineViewProps> = ({
  tasks,
  peopleById,
  onToggleStatus,
  onEditTask,
  onRemindTask,
  onAddSubTask,
  onToggleSubTask,
  onDeleteSubTask,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const today = toIsoDate(new Date());
  const nextWeek = addDaysIso(7);

  const buckets: { key: string; title: string; items: TaskItem[] }[] = [
    { key: 'overdue', title: 'Overdue', items: [] },
    { key: 'today', title: 'Active / Due Today', items: [] },
    { key: 'week', title: 'Next 7 Days', items: [] },
    { key: 'later', title: 'Later & Upcoming', items: [] },
    { key: 'done', title: 'Completed', items: [] },
  ];

  const sorted = [...tasks].sort((a, b) =>
    (a.endDate || a.startDate || '').localeCompare(b.endDate || b.startDate || '')
  );

  for (const task of sorted) {
    if (task.status === 'done') {
      buckets[4].items.push(task);
      continue;
    }
    const start = task.startDate || task.endDate;
    const end = task.endDate || task.startDate;
    if (!end) {
      buckets[3].items.push(task);
    } else if (end < today) {
      buckets[0].items.push(task);
    } else if (start <= today && end >= today) {
      buckets[1].items.push(task);
    } else if (start <= nextWeek) {
      buckets[2].items.push(task);
    } else {
      buckets[3].items.push(task);
    }
  }

  return (
    <div className="timeline-groups">
      {buckets
        .filter((b) => b.items.length > 0)
        .map((bucket) => (
          <section key={bucket.key} className="timeline-group">
            <div className="timeline-group-header">
              <h3 className="timeline-group-title">
                <span>{bucket.title}</span>
                <span className="chip-count">{bucket.items.length}</span>
              </h3>
            </div>
            <div className="timeline-cards">
              {bucket.items.map((task) => {
                const assignees = task.personIds
                  .map((id) => peopleById.get(id))
                  .filter((p): p is Person => Boolean(p));
                const urgency = getTimelineUrgencyLabel(task);
                const subTasks = task.subTasks ?? [];
                const isExpanded = Boolean(expandedIds[task.id]);

                return (
                  <article key={task.id} className="timeline-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 8,
                      }}
                    >
                      <div className={`task-work-title ${task.status === 'done' ? 'done' : ''}`}>
                        {task.work}
                      </div>
                      <span className={`urgency-pill urgency-${urgency.tone}`}>
                        {urgency.label}
                      </span>
                    </div>

                    {task.description && <p className="task-work-desc">{task.description}</p>}

                    <div className="timeline-card-meta">
                      <div className="meta-line">
                        <Users size={13} />
                        <span>
                          {assignees.length > 0
                            ? assignees.map((p) => `${p.name} (${p.role})`).join(', ')
                            : 'Unassigned'}
                        </span>
                      </div>
                      <div className="meta-line">
                        <MapPin size={13} />
                        <span>{task.location}</span>
                      </div>
                      <div className="meta-line">
                        <Calendar size={13} />
                        <span>{formatTimelineRange(task.startDate, task.endDate)}</span>
                      </div>
                    </div>

                    <div>
                      <SubTaskBadge
                        subTasks={subTasks}
                        expanded={isExpanded}
                        onToggleExpand={() =>
                          setExpandedIds((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                        }
                      />
                      {isExpanded && (
                        <div style={{ marginTop: 8 }}>
                          <SubTaskPanel
                            subTasks={subTasks}
                            onToggleSubTask={(subId) => onToggleSubTask(task.id, subId)}
                            onAddSubTask={(title) => onAddSubTask(task.id, title)}
                            onDeleteSubTask={(subId) => onDeleteSubTask(task.id, subId)}
                          />
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        paddingTop: 6,
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <button
                        type="button"
                        className={`status-btn status-${task.status}`}
                        onClick={() => onToggleStatus(task)}
                      >
                        {STATUS_LABELS[task.status]}
                      </button>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onRemindTask(task)}
                        >
                          <Bell size={12} /> Remind
                        </button>
                        <button
                          type="button"
                          className="btn btn-icon btn-sm"
                          onClick={() => onEditTask(task)}
                          aria-label={`Edit ${task.work}`}
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
    </div>
  );
};
