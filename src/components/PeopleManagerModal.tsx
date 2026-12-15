import React, { useMemo, useState } from 'react';
import { Check, Download, Phone, Trash2, UserPlus, Users, X } from 'lucide-react';
import { Job, Person } from '../types';
import { createId } from '../utils/storage';

interface PeopleManagerModalProps {
  currentJob: Job;
  otherJobs: Job[];
  onClose: () => void;
  onAddPerson: (person: Person) => void;
  onImportPeople: (people: Person[]) => void;
  onRemovePerson: (personId: string) => void;
}

export const PeopleManagerModal: React.FC<PeopleManagerModalProps> = ({
  currentJob,
  otherJobs,
  onClose,
  onAddPerson,
  onImportPeople,
  onRemovePerson,
}) => {
  const [tab, setTab] = useState<'team' | 'import'>('team');

  // Add new person form
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  // Import state
  const jobsWithPeople = useMemo(
    () => otherJobs.filter((j) => j.people.length > 0),
    [otherJobs]
  );
  const [sourceJobId, setSourceJobId] = useState<string>(jobsWithPeople[0]?.id ?? '');
  const [selectedImportIds, setSelectedImportIds] = useState<string[]>([]);

  const selectedSourceJob = useMemo(
    () => jobsWithPeople.find((j) => j.id === sourceJobId) ?? jobsWithPeople[0] ?? null,
    [jobsWithPeople, sourceJobId]
  );

  const existingSignatures = useMemo(() => {
    return new Set(
      currentJob.people.map(
        (p) => `${p.name.trim().toLowerCase()}::${p.role.trim().toLowerCase()}`
      )
    );
  }, [currentJob.people]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddPerson({
      id: createId('person'),
      name: name.trim(),
      role: role.trim() || 'Team Member',
      phone: phone.trim(),
      notes: notes.trim() || undefined,
    });
    setName('');
    setRole('');
    setPhone('');
    setNotes('');
  };

  const toggleImportSelection = (personId: string) => {
    setSelectedImportIds((prev) =>
      prev.includes(personId) ? prev.filter((id) => id !== personId) : [...prev, personId]
    );
  };

  const handleImportSelected = () => {
    if (!selectedSourceJob || selectedImportIds.length === 0) return;
    const toImport: Person[] = selectedSourceJob.people
      .filter((p) => selectedImportIds.includes(p.id))
      .map((p) => ({
        id: createId('person'),
        name: p.name,
        role: p.role,
        phone: p.phone,
        notes: p.notes,
        importedFromJobName: selectedSourceJob.name,
      }));
    onImportPeople(toImport);
    setSelectedImportIds([]);
    setTab('team');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">People in “{currentJob.name}”</h2>
          </div>
          <button type="button" className="btn btn-icon btn-subtle" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${tab === 'team' ? 'active' : ''}`}
              onClick={() => setTab('team')}
            >
              <Users size={15} />
              Add & Manage ({currentJob.people.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'import' ? 'active' : ''}`}
              onClick={() => setTab('import')}
            >
              <Download size={15} />
              Import from Other Jobs
            </button>
          </div>

          {tab === 'team' ? (
            <>
              <form onSubmit={handleAddSubmit} className="reminder-preview-box">
                <div className="field-label">
                  <UserPlus size={14} /> Add Person to This Job
                </div>
                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label" htmlFor="person-name">
                      Name *
                    </label>
                    <input
                      id="person-name"
                      className="input"
                      placeholder="Enter name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="person-role">
                      Role / Trade
                    </label>
                    <input
                      id="person-role"
                      className="input"
                      placeholder="Enter role"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label" htmlFor="person-phone">
                      Phone (for future WhatsApp / SMS reminders)
                    </label>
                    <input
                      id="person-phone"
                      className="input"
                      placeholder="Enter phone number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="person-notes">
                      Notes (Optional)
                    </label>
                    <input
                      id="person-notes"
                      className="input"
                      placeholder="Enter notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={!name.trim()}>
                    <UserPlus size={14} /> Add to Job
                  </button>
                </div>
              </form>

              <div className="field-group">
                <span className="field-label">
                  Current Job Roster ({currentJob.people.length})
                </span>
                {currentJob.people.length === 0 ? (
                  <div className="empty-state" style={{ padding: '24px 16px' }}>
                    <p>
                      No people added to <strong>{currentJob.name}</strong> yet. Add someone above
                      or switch to “Import from Other Jobs”.
                    </p>
                  </div>
                ) : (
                  <div className="people-roster-list">
                    {currentJob.people.map((person) => (
                      <div key={person.id} className="roster-row">
                        <div className="roster-row-info">
                          <div className="roster-row-name">
                            <span>{person.name}</span>
                            <span className="chip-count">{person.role}</span>
                            {person.importedFromJobName && (
                              <span className="quick-tag">
                                Imported from {person.importedFromJobName}
                              </span>
                            )}
                          </div>
                          <div className="roster-row-sub">
                            {person.phone ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <Phone size={11} /> {person.phone}
                              </span>
                            ) : (
                              'No phone saved yet'
                            )}
                            {person.notes ? ` · ${person.notes}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger-ghost"
                          onClick={() => onRemovePerson(person.id)}
                          title="Remove from this job"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="field-group" style={{ gap: 14 }}>
              <div className="info-banner">
                <Download size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Importing creates independent copies in <strong>{currentJob.name}</strong>. Changes
                  here will never affect the source job.
                </span>
              </div>

              {jobsWithPeople.length === 0 ? (
                <div className="empty-state" style={{ padding: '28px 16px' }}>
                  <p>
                    No other jobs have saved people yet. Add people directly in the first tab, or
                    once other jobs have people they will appear here for import.
                  </p>
                </div>
              ) : (
                <>
                  <div className="field-group">
                    <label className="field-label" htmlFor="source-job-select">
                      Select Source Job
                    </label>
                    <select
                      id="source-job-select"
                      className="select"
                      value={selectedSourceJob?.id ?? ''}
                      onChange={(e) => {
                        setSourceJobId(e.target.value);
                        setSelectedImportIds([]);
                      }}
                    >
                      {jobsWithPeople.map((job) => (
                        <option key={job.id} value={job.id}>
                          {job.name} ({job.people.length} people)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedSourceJob && (
                    <div className="people-roster-list">
                      {selectedSourceJob.people.map((person) => {
                        const sig = `${person.name.trim().toLowerCase()}::${person.role
                          .trim()
                          .toLowerCase()}`;
                        const alreadyInJob = existingSignatures.has(sig);
                        const checked = selectedImportIds.includes(person.id);

                        return (
                          <div
                            key={person.id}
                            className="roster-row"
                            style={{
                              cursor: alreadyInJob ? 'default' : 'pointer',
                              opacity: alreadyInJob ? 0.65 : 1,
                              borderColor: checked ? 'var(--accent)' : undefined,
                            }}
                            onClick={() => !alreadyInJob && toggleImportSelection(person.id)}
                          >
                            <div className="roster-row-info">
                              <div className="roster-row-name">
                                <span>{person.name}</span>
                                <span className="chip-count">{person.role}</span>
                                {alreadyInJob && (
                                  <span className="quick-tag">Already in this job</span>
                                )}
                              </div>
                              <div className="roster-row-sub">
                                {person.phone || 'No phone number'}
                                {person.notes ? ` · ${person.notes}` : ''}
                              </div>
                            </div>
                            {!alreadyInJob && (
                              <button
                                type="button"
                                className={`btn btn-sm ${checked ? 'btn-primary' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleImportSelection(person.id);
                                }}
                              >
                                {checked ? (
                                  <>
                                    <Check size={13} /> Selected
                                  </>
                                ) : (
                                  'Select'
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={selectedImportIds.length === 0}
                      onClick={handleImportSelected}
                    >
                      <Download size={14} /> Import Selected ({selectedImportIds.length})
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
