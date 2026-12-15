import React, { useState } from 'react';
import { Bell, Calendar, Edit3, MapPin, Trash2, Users } from 'lucide-react';
import { Person, TaskItem, TaskStatus } from '../types';
import { formatTimelineRange, getTimelineUrgencyLabel } from '../utils/dates';
import { SubTaskBadge, SubTaskPanel } from './SubTaskList';

interface TaskTableProps {
  tasks: TaskItem[];
  peopleById: Map<string, Person>;
  onToggleStatus: (task: TaskItem) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onRemindTask: (task: TaskItem) => void;
  onFilterByPerson: (personId: string) => void;
  onFilterByLocation: (location: string) => void;
  onAddSubTask: (taskId: string, title: string) => void;
  onToggleSubTask: (taskId: string, subTaskId: string) => void;
  onDeleteSubTask: (taskId: string, subTaskId: string) => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Completed',
};

export const TaskTable: React.FC<TaskTableProps> = ({
  tasks,
  peopleById,
  onToggleStatus,
  onEditTask,
  onDeleteTask,
  onRemindTask,
  onFilterByPerson,
  onFilterByLocation,
  onAddSubTask,
  onToggleSubTask,
  onDeleteSubTask,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (taskId: string) => {
    setExpandedIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  return (
    <>
      {/* Desktop Table */}
      <div className="table-card desktop-only-table">
        <div className="table-scroll">
          <table className="task-table">
            <thead>
              <tr>
                <th>Work & Sub-tasks</th>
                <th>People Involved</th>
                <th>Location</th>
                <th>Timeline</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const assignees = task.personIds
                  .map((id) => peopleById.get(id))
                  .filter((p): p is Person => Boolean(p));
                const urgency = getTimelineUrgencyLabel(task);
                const subTasks = task.subTasks ?? [];
                const isExpanded = Boolean(expandedIds[task.id]);

                return (
                  <tr key={task.id}>
                    <td>
                      <div className={`task-work-title ${task.status === 'done' ? 'done' : ''}`}>
                        {task.work}
                      </div>
                      {task.description && <p className="task-work-desc">{task.description}</p>}
                      <div style={{ marginTop: 8 }}>
                        <SubTaskBadge
                          subTasks={subTasks}
                          expanded={isExpanded}
                          onToggleExpand={() => toggleExpand(task.id)}
                        />
                      </div>
                      {isExpanded && (
                        <div style={{ marginTop: 8, maxWidth: 380 }}>
                          <SubTaskPanel
                            subTasks={subTasks}
                            onToggleSubTask={(subId) => onToggleSubTask(task.id, subId)}
                            onAddSubTask={(title) => onAddSubTask(task.id, title)}
                            onDeleteSubTask={(subId) => onDeleteSubTask(task.id, subId)}
                          />
                        </div>
                      )}
                    </td>

                    <td>
                      {assignees.length === 0 ? (
                        <span style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                          Unassigned
                        </span>
                      ) : (
                        <div className="badge-list">
                          {assignees.map((person) => (
                            <button
                              key={person.id}
                              type="button"
                              className="person-badge"
                              title={`Filter tasks for ${person.name}`}
                              onClick={() => onFilterByPerson(person.id)}
                            >
                              <span>{person.name}</span>
                              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                                {person.role}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="location-badge"
                        title={`Filter tasks at ${task.location}`}
                        onClick={() => onFilterByLocation(task.location)}
                      >
                        <MapPin size={12} />
                        <span>{task.location}</span>
                      </button>
                    </td>

                    <td>
                      <div className="timeline-cell">
                        <span
                          className="timeline-dates"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        >
                          <Calendar size={12} style={{ color: 'var(--text-muted)' }} />
                          {formatTimelineRange(task.startDate, task.endDate)}
                        </span>
                        <span className={`urgency-pill urgency-${urgency.tone}`}>
                          {urgency.label}
                        </span>
                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className={`status-btn status-${task.status}`}
                        onClick={() => onToggleStatus(task)}
                        title="Click to cycle status"
                      >
                        {STATUS_LABELS[task.status]}
                      </button>
                    </td>

                    <td>
                      <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onRemindTask(task)}
                          title="Preview WhatsApp / SMS reminder (Stage 2 ready)"
                        >
                          <Bell size={13} /> Remind
                        </button>
                        <button
                          type="button"
                          className="btn btn-icon btn-sm"
                          onClick={() => onEditTask(task)}
                          title="Edit task"
                          aria-label={`Edit ${task.work}`}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-icon btn-sm btn-danger-ghost"
                          onClick={() => onDeleteTask(task.id)}
                          title="Delete task"
                          aria-label={`Delete ${task.work}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Phone Card List */}
      <div className="mobile-task-list">
        {tasks.map((task) => {
          const assignees = task.personIds
            .map((id) => peopleById.get(id))
            .filter((p): p is Person => Boolean(p));
          const urgency = getTimelineUrgencyLabel(task);
          const subTasks = task.subTasks ?? [];
          const isExpanded = Boolean(expandedIds[task.id]);

          return (
            <article key={task.id} className="mobile-task-card">
              <div className="mobile-card-top">
                <div className={`task-work-title ${task.status === 'done' ? 'done' : ''}`}>
                  {task.work}
                </div>
                <button
                  type="button"
                  className={`status-btn status-${task.status}`}
                  onClick={() => onToggleStatus(task)}
                >
                  {STATUS_LABELS[task.status]}
                </button>
              </div>

              {task.description && <p className="task-work-desc">{task.description}</p>}

              <div className="mobile-card-fields">
                <div className="mobile-field-row">
                  <Users size={13} />
                  {assignees.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                  ) : (
                    <div className="badge-list">
                      {assignees.map((person) => (
                        <button
                          key={person.id}
                          type="button"
                          className="person-badge"
                          onClick={() => onFilterByPerson(person.id)}
                        >
                          <span>{person.name}</span>
                          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                            {person.role}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mobile-field-row">
                  <MapPin size={13} />
                  <button
                    type="button"
                    className="location-badge"
                    onClick={() => onFilterByLocation(task.location)}
                  >
                    {task.location}
                  </button>
                </div>

                <div className="mobile-field-row">
                  <Calendar size={13} />
                  <span className="timeline-dates">
                    {formatTimelineRange(task.startDate, task.endDate)}
                  </span>
                  <span className={`urgency-pill urgency-${urgency.tone}`}>
                    {urgency.label}
                  </span>
                </div>
              </div>

              <div>
                <SubTaskBadge
                  subTasks={subTasks}
                  expanded={isExpanded}
                  onToggleExpand={() => toggleExpand(task.id)}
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

              <div className="mobile-card-actions">
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => onRemindTask(task)}
                >
                  <Bell size={13} /> Remind
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => onEditTask(task)}
                >
                  <Edit3 size={13} /> Edit
                </button>
                <button
                  type="button"
                  className="btn btn-icon btn-sm btn-danger-ghost"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Delete ${task.work}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
};
