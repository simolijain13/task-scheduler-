import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';

interface NewJobModalProps {
  onClose: () => void;
  onCreate: (name: string, description: string) => void;
}

export const NewJobModal: React.FC<NewJobModalProps> = ({ onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, description.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Create New Job</h2>
          <button type="button" className="btn btn-icon btn-subtle" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="info-banner">
              <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>Complete Fresh Start:</strong> A new job starts completely empty with{' '}
                <strong>no people or tasks</strong> carried over from previous jobs. You can add new
                people or selectively import people from other jobs afterwards.
              </span>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="job-name-input">
                Job Name *
              </label>
              <input
                id="job-name-input"
                className="input"
                type="text"
                placeholder="Enter job name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="job-desc-input">
                Description (Optional)
              </label>
              <textarea
                id="job-desc-input"
                className="textarea"
                rows={3}
                placeholder="Enter job description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
              Create Fresh Job
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
