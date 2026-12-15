import React from 'react';
import {
  Calendar,
  CalendarRange,
  CheckCircle2,
  ListFilter,
  MapPin,
  RotateCcw,
  Search,
  Table2,
  Users,
} from 'lucide-react';
import { FilterState, Person, TaskStatus, TimelineBucket, ViewMode } from '../types';

interface FilterBarProps {
  filters: FilterState;
  people: Person[];
  locations: string[];
  totalCount: number;
  filteredCount: number;
  viewMode: ViewMode;
  onChangeFilters: (next: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onChangeViewMode: (mode: ViewMode) => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  people,
  locations,
  totalCount,
  filteredCount,
  viewMode,
  onChangeFilters,
  onResetFilters,
  onChangeViewMode,
}) => {
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.personId !== 'all' ||
    filters.location !== 'all' ||
    filters.timelineBucket !== 'all' ||
    filters.status !== 'all';

  const selectedPerson = people.find((p) => p.id === filters.personId);

  return (
    <section className="filter-panel" aria-label="Task Filters">
      <div className="filter-controls">
        <div className="field-group">
          <label className="field-label" htmlFor="filter-search">
            <Search size={12} /> Work
          </label>
          <div className="input-with-icon">
            <Search size={14} />
            <input
              id="filter-search"
              className="input"
              type="text"
              placeholder="Search work or details..."
              value={filters.search}
              onChange={(e) => onChangeFilters({ search: e.target.value })}
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="filter-person">
            <Users size={12} /> Person
          </label>
          <select
            id="filter-person"
            className="select"
            value={filters.personId}
            onChange={(e) => onChangeFilters({ personId: e.target.value })}
          >
            <option value="all">All People</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name} ({person.role})
              </option>
            ))}
            <option value="unassigned">Unassigned</option>
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="filter-location">
            <MapPin size={12} /> Location
          </label>
          <select
            id="filter-location"
            className="select"
            value={filters.location}
            onChange={(e) => onChangeFilters({ location: e.target.value })}
          >
            <option value="all">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="filter-timeline">
            <Calendar size={12} /> Timeline
          </label>
          <select
            id="filter-timeline"
            className="select"
            value={filters.timelineBucket}
            onChange={(e) =>
              onChangeFilters({ timelineBucket: e.target.value as TimelineBucket })
            }
          >
            <option value="all">All Timelines</option>
            <option value="overdue">Overdue</option>
            <option value="today">Active Today</option>
            <option value="this_week">Next 7 Days</option>
            <option value="upcoming">Later / Upcoming</option>
            <option value="custom">Custom Date Range</option>
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="filter-status">
            <CheckCircle2 size={12} /> Status
          </label>
          <select
            id="filter-status"
            className="select"
            value={filters.status}
            onChange={(e) =>
              onChangeFilters({ status: e.target.value as 'all' | TaskStatus })
            }
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Completed</option>
          </select>
        </div>
      </div>

      {filters.timelineBucket === 'custom' && (
        <div className="custom-date-row">
          <span className="field-label">
            <ListFilter size={13} /> Date Window:
          </span>
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={filters.dateFrom}
            onChange={(e) => onChangeFilters({ dateFrom: e.target.value })}
            aria-label="Filter from date"
          />
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>to</span>
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={filters.dateTo}
            onChange={(e) => onChangeFilters({ dateTo: e.target.value })}
            aria-label="Filter to date"
          />
        </div>
      )}

      <div className="filter-footer">
        <div className="filter-summary">
          <span>
            Showing <strong>{filteredCount}</strong> of <strong>{totalCount}</strong> tasks
          </span>
          {selectedPerson && (
            <span className="active-filter-tag">
              Person: {selectedPerson.name} ({selectedPerson.role})
            </span>
          )}
          {filters.personId === 'unassigned' && (
            <span className="active-filter-tag">Person: Unassigned</span>
          )}
          {filters.location !== 'all' && (
            <span className="active-filter-tag">Location: {filters.location}</span>
          )}
          {filters.timelineBucket !== 'all' && (
            <span className="active-filter-tag">
              Timeline: {filters.timelineBucket.replace('_', ' ')}
            </span>
          )}
          {filters.status !== 'all' && (
            <span className="active-filter-tag">
              Status: {filters.status.replace('_', ' ')}
            </span>
          )}
          {hasActiveFilters && (
            <button type="button" className="btn btn-sm btn-subtle" onClick={onResetFilters}>
              <RotateCcw size={12} /> Clear Filters
            </button>
          )}
        </div>

        <div className="view-toggle" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'table'}
            className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('table')}
          >
            <Table2 size={14} /> Fields Table
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'timeline'}
            className={`view-toggle-btn ${viewMode === 'timeline' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('timeline')}
          >
            <CalendarRange size={14} /> Schedule View
          </button>
        </div>
      </div>
    </section>
  );
};
