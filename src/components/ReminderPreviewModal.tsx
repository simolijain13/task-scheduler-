import React, { useState } from 'react';
import { Check, Copy, MessageSquare, Phone, Send, X } from 'lucide-react';
import { Job, Person, TaskItem } from '../types';
import { formatTimelineRange } from '../utils/dates';

interface ReminderPreviewModalProps {
  job: Job;
  task: TaskItem;
  assignees: Person[];
  onClose: () => void;
}

export const ReminderPreviewModal: React.FC<ReminderPreviewModalProps> = ({
  job,
  task,
  assignees,
  onClose,
}) => {
  const [selectedPersonId, setSelectedPersonId] = useState<string>(assignees[0]?.id ?? '');
  const [copied, setCopied] = useState(false);

  const selectedPerson = assignees.find((p) => p.id === selectedPersonId) ?? assignees[0] ?? null;

  const defaultMessage = selectedPerson
    ? `Hi ${selectedPerson.name}, reminder for ${job.name}: "${task.work}" (${task.location}) — Timeline: ${formatTimelineRange(
        task.startDate,
        task.endDate
      )}.`
    : `Reminder for ${job.name}: "${task.work}" (${task.location}) — Timeline: ${formatTimelineRange(
        task.startDate,
        task.endDate
      )}.`;

  const [message, setMessage] = useState(defaultMessage);

  const handlePersonSwitch = (personId: string) => {
    setSelectedPersonId(personId);
    const p = assignees.find((item) => item.id === personId);
    if (p) {
      setMessage(
        `Hi ${p.name}, reminder for ${job.name}: "${task.work}" (${task.location}) — Timeline: ${formatTimelineRange(
          task.startDate,
          task.endDate
        )}.`
      );
    }
  };

  const sanitizedPhone = (selectedPerson?.phone ?? '').replace(/[^\d]/g, '');
  const whatsappUrl = sanitizedPhone
    ? `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  const smsUrl = selectedPerson?.phone
    ? `sms:${selectedPerson.phone}?body=${encodeURIComponent(message)}`
    : `sms:?body=${encodeURIComponent(message)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 className="modal-title">Reminder Preview</h2>
            <span className="stage-pill">Future Stage Ready</span>
          </div>
          <button type="button" className="btn btn-icon btn-subtle" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="info-banner">
            <MessageSquare size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Stage 2 Integration Hook:</strong> Automated scheduled WhatsApp & SMS
              dispatch will connect here in future stages. For now, you can preview, copy, or open
              this reminder directly in WhatsApp or SMS.
            </span>
          </div>

          {assignees.length === 0 ? (
            <div className="empty-state" style={{ padding: '22px 16px' }}>
              <p>No person is assigned to this task yet. Edit the task to assign someone first.</p>
            </div>
          ) : (
            <>
              {assignees.length > 1 && (
                <div className="field-group">
                  <span className="field-label">Recipient</span>
                  <div className="selectable-chip-grid">
                    {assignees.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`select-chip ${p.id === selectedPerson?.id ? 'active' : ''}`}
                        onClick={() => handlePersonSwitch(p.id)}
                      >
                        {p.name} ({p.role})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedPerson && (
                <div className="roster-row">
                  <div className="roster-row-info">
                    <div className="roster-row-name">
                      <span>{selectedPerson.name}</span>
                      <span className="chip-count">{selectedPerson.role}</span>
                    </div>
                    <div className="roster-row-sub">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Phone size={12} />
                        {selectedPerson.phone || 'No phone number stored for this person'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="field-group">
                <label className="field-label" htmlFor="reminder-msg">
                  Message Content
                </label>
                <textarea
                  id="reminder-msg"
                  className="textarea"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="btn" onClick={handleCopy}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy Text'}
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  <Send size={14} /> Open in WhatsApp
                </a>
                <a href={smsUrl} className="btn" style={{ textDecoration: 'none' }}>
                  <MessageSquare size={14} /> Open SMS
                </a>
              </div>
            </>
          )}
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
