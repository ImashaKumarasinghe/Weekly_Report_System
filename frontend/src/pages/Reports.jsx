import React, { useState, useEffect } from 'react';
import { Calendar, Layers, CheckSquare, ChevronRight, MessageSquare, AlertTriangle, Plus, Trash2, Clock, FileEdit, CheckCircle } from 'lucide-react';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [editingId, setEditingId] = useState(null);
  const [weekStartDate, setWeekStartDate] = useState(getMonday(new Date()).toISOString().split('T')[0]);
  const [projectId, setProjectId] = useState('');
  const [hoursWorked, setHoursWorked] = useState('');
  const [notes, setNotes] = useState('');

  // Lists
  const [completedList, setCompletedList] = useState(['']);
  const [plannedList, setPlannedList] = useState(['']);
  const [blockersList, setBlockersList] = useState(['']);

  // Fetch data
  useEffect(() => {
    fetchHistory();
    fetchProjects();
  }, []);

  // Helper to get Monday of a week
  function getMonday(d) {
    d = new Date(d);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    return new Date(d.setDate(diff));
  }

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/reports/my', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setReports(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/projects', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setProjects(data);
        if (data.length > 0) setProjectId(data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDateChange = (e) => {
    const selectedDate = new Date(e.target.value);
    const monday = getMonday(selectedDate).toISOString().split('T')[0];
    setWeekStartDate(monday);
  };

  // List management helpers
  const updateListItem = (list, index, val, setter) => {
    const updated = [...list];
    updated[index] = val;
    setter(updated);
  };

  const addListItem = (list, setter) => {
    setter([...list, '']);
  };

  const removeListItem = (list, index, setter) => {
    if (list.length === 1) {
      setter(['']);
    } else {
      setter(list.filter((_, i) => i !== index));
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setWeekStartDate(getMonday(new Date()).toISOString().split('T')[0]);
    if (projects.length > 0) setProjectId(projects[0].id);
    setHoursWorked('');
    setNotes('');
    setCompletedList(['']);
    setPlannedList(['']);
    setBlockersList(['']);
  };

  const handleEditClick = (report) => {
    setEditingId(report.id);
    setWeekStartDate(report.week_start_date);
    setProjectId(report.project_id);
    setHoursWorked(report.hours_worked || '');
    setNotes(report.notes || '');
    setCompletedList(report.tasks_completed.length > 0 ? report.tasks_completed : ['']);
    setPlannedList(report.tasks_planned.length > 0 ? report.tasks_planned : ['']);
    setBlockersList(report.blockers.length > 0 ? report.blockers : ['']);
    
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveReport = async (isDraft) => {
    // Validate
    const filteredCompleted = completedList.filter(item => item.trim() !== '');
    const filteredPlanned = plannedList.filter(item => item.trim() !== '');
    const filteredBlockers = blockersList.filter(item => item.trim() !== '');

    if (filteredCompleted.length === 0 || filteredPlanned.length === 0) {
      setError('Please add at least one completed task and one planned task.');
      return;
    }

    if (!projectId) {
      setError('Please select a project/category.');
      return;
    }

    setError('');
    setSuccess('');

    const reportBody = {
      week_start_date: weekStartDate,
      project_id: parseInt(projectId),
      tasks_completed: filteredCompleted,
      tasks_planned: filteredPlanned,
      blockers: filteredBlockers,
      hours_worked: hoursWorked ? parseFloat(hoursWorked) : null,
      notes: notes,
      isDraft
    };

    try {
      const token = localStorage.getItem('token');
      const url = editingId ? `/api/reports/${editingId}` : '/api/reports';
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(reportBody)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(isDraft ? 'Draft saved successfully!' : 'Weekly report submitted successfully!');
        resetForm();
        fetchHistory();
      } else {
        setError(data.error || 'Failed to submit report');
      }
    } catch (err) {
      setError('Server connection failed. Could not submit report.');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Weekly Reports</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Create, edit, and submit your weekly progress. Reports are locked to team formats for consistency.
        </p>
      </div>

      <div className="dashboard-grid">
        {/* Creation Form */}
        <div>
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileEdit size={20} className="text-primary" />
              {editingId ? 'Edit Weekly Report' : 'Create Weekly Report'}
            </h3>

            {error && (
              <div className="alert alert-danger" style={{ fontSize: '0.9rem' }}>
                <span>⚠️ {error}</span>
              </div>
            )}

            {success && (
              <div className="alert alert-success" style={{ fontSize: '0.9rem' }}>
                <span>🎉 {success}</span>
              </div>
            )}

            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="form-label" htmlFor="week-select">Select Week (Monday Start)</label>
                <div style={{ position: 'relative' }}>
                  <Calendar size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="week-select"
                    type="date"
                    className="form-control"
                    style={{ paddingLeft: '2.5rem' }}
                    value={weekStartDate}
                    onChange={handleDateChange}
                  />
                </div>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                  Will snap to Monday of the selected week: <strong>{weekStartDate}</strong>
                </small>
              </div>

              <div>
                <label className="form-label" htmlFor="project-select">Project / Category Tag</label>
                <div style={{ position: 'relative' }}>
                  <Layers size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <select
                    id="project-select"
                    className="form-control"
                    style={{ paddingLeft: '2.5rem' }}
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* List Builder: Tasks Completed */}
            <div className="form-group">
              <label className="form-label">Tasks Completed</label>
              <div className="list-builder">
                {completedList.map((item, index) => (
                  <div key={index} className="list-item-row">
                    <CheckSquare size={16} style={{ color: 'var(--success)' }} />
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`Task ${index + 1}`}
                      value={item}
                      onChange={(e) => updateListItem(completedList, index, e.target.value, setCompletedList)}
                    />
                    <button 
                      type="button" 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.65rem' }}
                      onClick={() => removeListItem(completedList, index, setCompletedList)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm" 
                  style={{ width: 'fit-content', marginTop: '0.25rem' }}
                  onClick={() => addListItem(completedList, setCompletedList)}
                >
                  <Plus size={14} /> Add Task
                </button>
              </div>
            </div>

            {/* List Builder: Tasks Planned */}
            <div className="form-group">
              <label className="form-label">Tasks Planned for Next Week</label>
              <div className="list-builder">
                {plannedList.map((item, index) => (
                  <div key={index} className="list-item-row">
                    <ChevronRight size={16} style={{ color: 'var(--primary)' }} />
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`Plan ${index + 1}`}
                      value={item}
                      onChange={(e) => updateListItem(plannedList, index, e.target.value, setPlannedList)}
                    />
                    <button 
                      type="button" 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.65rem' }}
                      onClick={() => removeListItem(plannedList, index, setPlannedList)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm" 
                  style={{ width: 'fit-content', marginTop: '0.25rem' }}
                  onClick={() => addListItem(plannedList, setPlannedList)}
                >
                  <Plus size={14} /> Add Plan
                </button>
              </div>
            </div>

            {/* List Builder: Blockers */}
            <div className="form-group">
              <label className="form-label">Blockers / Challenges (Optional)</label>
              <div className="list-builder">
                {blockersList.map((item, index) => (
                  <div key={index} className="list-item-row">
                    <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`Blocker ${index + 1}`}
                      value={item}
                      onChange={(e) => updateListItem(blockersList, index, e.target.value, setBlockersList)}
                    />
                    <button 
                      type="button" 
                      className="btn btn-secondary btn-sm" 
                      style={{ padding: '0.65rem' }}
                      onClick={() => removeListItem(blockersList, index, setBlockersList)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm" 
                  style={{ width: 'fit-content', marginTop: '0.25rem' }}
                  onClick={() => addListItem(blockersList, setBlockersList)}
                >
                  <Plus size={14} /> Add Blocker
                </button>
              </div>
            </div>

            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '1rem' }}>
              <div>
                <label className="form-label" htmlFor="hours-input">Hours Worked</label>
                <div style={{ position: 'relative' }}>
                  <Clock size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="hours-input"
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="40"
                    className="form-control"
                    style={{ paddingLeft: '2.2rem' }}
                    value={hoursWorked}
                    onChange={(e) => setHoursWorked(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="form-label" htmlFor="notes-input">Notes / Links (Optional)</label>
                <textarea
                  id="notes-input"
                  className="form-control"
                  rows="2"
                  placeholder="Link to docs or sprint board..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                ></textarea>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={resetForm}
              >
                Clear / Reset
              </button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                onClick={() => handleSaveReport(true)}
              >
                Save as Draft
              </button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => handleSaveReport(false)}
              >
                <CheckCircle size={16} />
                Submit Report
              </button>
            </div>
          </div>
        </div>

        {/* Submission History */}
        <div>
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Submission History</h3>
            
            {loading ? (
              <p style={{ color: 'var(--text-secondary)' }}>Loading history...</p>
            ) : reports.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>No reports submitted yet.</p>
            ) : (
              <div className="reports-list">
                {reports.map((report) => (
                  <div key={report.id} className="report-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <span style={{ fontWeight: '700', fontSize: '1rem' }}>Week of {report.week_start_date}</span>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          Project: <strong>{report.project_name}</strong>
                          {report.hours_worked > 0 && ` • Logged: ${report.hours_worked}h`}
                        </div>
                      </div>
                      <span className={`badge badge-${report.status}`}>{report.status}</span>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <strong>Completed:</strong> {report.tasks_completed.join(', ')}
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {report.submitted_at ? `Submitted: ${new Date(report.submitted_at).toLocaleDateString()}` : 'Not submitted (Draft)'}
                      </span>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => handleEditClick(report)}
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
