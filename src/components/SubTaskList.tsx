import React, { useState } from 'react';
import { Check, ListChecks, Plus, Trash2 } from 'lucide-react';
import { SubTask } from '../types';

interface SubTaskBadgeProps {
  subTasks: SubTask[];
  expanded: boolean;
  onToggleExpand: () => void;
}

export const SubTaskBadge: React.FC<SubTaskBadgeProps> = ({
  subTasks,
  expanded,
  onToggleExpand,
}) => {
  const total = subTasks.length;
  const doneCount = subTasks.filter((s) => s.done).length;
  const allDone = total > 0 && doneCount === total;

  return (
    <button
      type="button"
      className={`subtask-pill ${expanded ? 'expanded' : ''} ${allDone ? 'all-done' : ''}`}
      onClick={onToggleExpand}
      title={expanded ? 'Hide sub-tasks' : 'Show or add sub-tasks'}
    >
      <ListChecks size={12} />
      <span>
        {total === 0 ? 'Add sub-task' : `${doneCount}/${total} sub-tasks`}
      </span>
    </button>
  );
};

interface SubTaskPanelProps {
  subTasks: SubTask[];
  onToggleSubTask: (subTaskId: string) => void;
  onAddSubTask: (title: string) => void;
  onDeleteSubTask: (subTaskId: string) => void;
}

export const SubTaskPanel: React.FC<SubTaskPanelProps> = ({
  subTasks,
  onToggleSubTask,
  onAddSubTask,
  onDeleteSubTask,
}) => {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddSubTask(trimmed);
    setDraft('');
  };

  return (
    <div className="subtask-panel">
      {subTasks.length > 0 && (
        <ul className="subtask-list">
          {subTasks.map((sub) => (
            <li key={sub.id} className={`subtask-row ${sub.done ? 'done' : ''}`}>
              <button
                type="button"
                className={`subtask-check ${sub.done ? 'checked' : ''}`}
                onClick={() => onToggleSubTask(sub.id)}
                aria-label={sub.done ? `Mark "${sub.title}" incomplete` : `Mark "${sub.title}" done`}
              >
                {sub.done && <Check size={11} strokeWidth={3} />}
              </button>
              <span
                className="subtask-title"
                onClick={() => onToggleSubTask(sub.id)}
              >
                {sub.title}
              </span>
              <button
                type="button"
                className="btn btn-icon btn-sm btn-danger-ghost subtask-delete"
                onClick={() => onDeleteSubTask(sub.id)}
                aria-label={`Delete sub-task ${sub.title}`}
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
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
        />
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={!draft.trim()}
          onClick={handleAdd}
        >
          <Plus size={13} /> Add
        </button>
      </div>
    </div>
  );
};
