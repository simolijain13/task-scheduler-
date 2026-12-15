import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  MessageSquare,
  Phone,
  Send,
  Square,
  Users,
  X,
} from 'lucide-react';
import { Job, Person, TaskItem } from '../types';
import { formatTimelineRange } from '../utils/dates';

interface ReminderPreviewModalProps {
  job: Job;
  task: TaskItem;
  onClose: () => void;
}

function buildDefaultMessage(job: Job, task: TaskItem, selectedPeople: Person[]): string {
  const timeline = formatTimelineRange(task.startDate, task.endDate);
  if (selectedPeople.length === 1) {
    return `Hi ${selectedPeople[0].name}, reminder for ${job.name}: "${task.work}" (${task.location}) — Timeline: ${timeline}.`;
  }
  return `Reminder for ${job.name}: "${task.work}" (${task.location}) — Timeline: ${timeline}.`;
}

function sanitizeWaDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = sanitizeWaDigits(phone);
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function buildSmsUrl(phones: string[], text: string): string {
  const cleaned = phones.map((p) => p.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return `sms:?body=${encodeURIComponent(text)}`;
  }
  return `sms:${cleaned.join(',')}?body=${encodeURIComponent(text)}`;
}

export const ReminderPreviewModal: React.FC<ReminderPreviewModalProps> = ({
  job,
  task,
  onClose,
}) => {
  // Put task assignees first, followed by other people in this job
  const orderedPeople = useMemo(() => {
    const assignedSet = new Set(task.personIds);
    const assigned = job.people.filter((p) => assignedSet.has(p.id));
    const others = job.people.filter((p) => !assignedSet.has(p.id));
    return [...assigned, ...others];
  }, [job.people, task.personIds]);

  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (task.personIds.length > 0) {
      return task.personIds.filter((id) => job.people.some((p) => p.id === id));
    }
    return job.people.map((p) => p.id);
  });

  const selectedPeople = useMemo(
    () => orderedPeople.filter((p) => selectedIds.includes(p.id)),
    [orderedPeople, selectedIds]
  );

  const [message, setMessage] = useState<string>(() =>
    buildDefaultMessage(
      job,
      task,
      orderedPeople.filter((p) =>
        task.personIds.length > 0 ? task.personIds.includes(p.id) : true
      )
    )
  );
  const [hasCustomMessage, setHasCustomMessage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sentMap, setSentMap] = useState<Record<string, 'whatsapp' | 'sms'>>({});

  const assignedSet = useMemo(() => new Set(task.personIds), [task.personIds]);
  const allSelected = orderedPeople.length > 0 && selectedIds.length === orderedPeople.length;

  const updateSelection = (nextIds: string[]) => {
    setSelectedIds(nextIds);
    if (!hasCustomMessage) {
      const nextPeople = orderedPeople.filter((p) => nextIds.includes(p.id));
      setMessage(buildDefaultMessage(job, task, nextPeople));
    }
  };

  const togglePerson = (personId: string) => {
    const exists = selectedIds.includes(personId);
    const next = exists
      ? selectedIds.filter((id) => id !== personId)
      : [...selectedIds, personId];
    updateSelection(next);
  };

  const handleSelectAll = () => {
    updateSelection(orderedPeople.map((p) => p.id));
  };

  const handleDeselectAll = () => {
    updateSelection([]);
  };

  const getPersonalizedText = (person: Person): string => {
    if (hasCustomMessage) return message;
    return `Hi ${person.name}, reminder for ${job.name}: "${task.work}" (${task.location}) — Timeline: ${formatTimelineRange(
      task.startDate,
      task.endDate
    )}.`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const markSent = (personId: string, channel: 'whatsapp' | 'sms') => {
    setSentMap((prev) => ({ ...prev, [personId]: channel }));
  };

  const nextUnsentWhatsAppPerson =
    selectedPeople.find((p) => sentMap[p.id] !== 'whatsapp') ?? selectedPeople[0] ?? null;

  const selectedPhones = selectedPeople.map((p) => p.phone).filter((p) => p.trim() !== '');
  const groupSmsUrl = buildSmsUrl(selectedPhones, message);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MessageSquare size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="modal-title">Send WhatsApp / SMS Reminder</h2>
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
          {orderedPeople.length === 0 ? (
            <div className="empty-state" style={{ padding: '22px 16px' }}>
              <p>
                No people are in <strong>{job.name}</strong> yet. Add people to this job first to
                send WhatsApp or SMS reminders.
              </p>
            </div>
          ) : (
            <>
              <div className="field-group">
                <div className="recipient-toolbar">
                  <span className="field-label">
                    <Users size={13} /> Recipients ({selectedPeople.length} of{' '}
                    {orderedPeople.length} selected)
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${allSelected ? 'btn-primary' : ''}`}
                      onClick={handleSelectAll}
                      disabled={allSelected}
                    >
                      <CheckSquare size={13} /> Select All
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-subtle"
                      onClick={handleDeselectAll}
                      disabled={selectedIds.length === 0}
                    >
                      <Square size={13} /> Deselect All
                    </button>
                  </div>
                </div>

                <div className="people-roster-list">
                  {orderedPeople.map((person) => {
                    const isSelected = selectedIds.includes(person.id);
                    const isAssigned = assignedSet.has(person.id);
                    const sentChannel = sentMap[person.id];
                    const personalizedText = getPersonalizedText(person);

                    return (
                      <div
                        key={person.id}
                        className={`roster-row recipient-row ${isSelected ? 'selected' : ''}`}
                        onClick={() => togglePerson(person.id)}
                      >
                        <div className="recipient-left">
                          <input
                            type="checkbox"
                            className="recipient-checkbox"
                            checked={isSelected}
                            onChange={() => togglePerson(person.id)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select ${person.name}`}
                          />
                          <div className="roster-row-info">
                            <div className="roster-row-name">
                              <span>{person.name}</span>
                              <span className="chip-count">{person.role}</span>
                              {isAssigned && <span className="quick-tag">Assigned</span>}
                              {sentChannel && (
                                <span className="urgency-pill urgency-done">
                                  Opened in {sentChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                                </span>
                              )}
                            </div>
                            <div className="roster-row-sub">
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                <Phone size={11} />
                                {person.phone || 'No phone number saved'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <div
                            className="row-actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <a
                              href={buildWhatsAppUrl(person.phone, personalizedText)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-subtle"
                              style={{ textDecoration: 'none' }}
                              onClick={() => markSent(person.id, 'whatsapp')}
                              title={`Send WhatsApp to ${person.name}`}
                            >
                              <Send size={12} /> WhatsApp
                            </a>
                            <a
                              href={buildSmsUrl(person.phone ? [person.phone] : [], personalizedText)}
                              className="btn btn-sm btn-subtle"
                              style={{ textDecoration: 'none' }}
                              onClick={() => markSent(person.id, 'sms')}
                              title={`Send SMS to ${person.name}`}
                            >
                              <MessageSquare size={12} /> SMS
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="field-group">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label className="field-label" htmlFor="reminder-msg">
                    Reminder Message
                  </label>
                  {hasCustomMessage && (
                    <button
                      type="button"
                      className="quick-tag"
                      onClick={() => {
                        setHasCustomMessage(false);
                        setMessage(buildDefaultMessage(job, task, selectedPeople));
                      }}
                    >
                      Reset Default Text
                    </button>
                  )}
                </div>
                <textarea
                  id="reminder-msg"
                  className="textarea"
                  rows={3}
                  value={message}
                  onChange={(e) => {
                    setHasCustomMessage(true);
                    setMessage(e.target.value);
                  }}
                />
              </div>

              {selectedPeople.length === 0 ? (
                <div className="info-banner">
                  <span>Select at least one person above (or click Select All) to send a reminder.</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button type="button" className="btn" onClick={handleCopy}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy Message'}
                  </button>

                  {nextUnsentWhatsAppPerson && (
                    <a
                      href={buildWhatsAppUrl(
                        nextUnsentWhatsAppPerson.phone,
                        getPersonalizedText(nextUnsentWhatsAppPerson)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                      style={{ textDecoration: 'none' }}
                      onClick={() => markSent(nextUnsentWhatsAppPerson.id, 'whatsapp')}
                    >
                      <Send size={14} />
                      {selectedPeople.length === 1
                        ? `Send WhatsApp to ${selectedPeople[0].name}`
                        : `Send WhatsApp (${selectedPeople.filter((p) => sentMap[p.id] === 'whatsapp').length}/${selectedPeople.length} · Next: ${nextUnsentWhatsAppPerson.name})`}
                    </a>
                  )}

                  <a
                    href={groupSmsUrl}
                    className="btn"
                    style={{ textDecoration: 'none' }}
                    onClick={() => {
                      selectedPeople.forEach((p) => markSent(p.id, 'sms'));
                    }}
                  >
                    <MessageSquare size={14} />
                    {selectedPeople.length === 1
                      ? `Send SMS to ${selectedPeople[0].name}`
                      : `Send SMS to Selected (${selectedPeople.length})`}
                  </a>
                </div>
              )}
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
