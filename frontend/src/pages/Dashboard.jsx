import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { 
  Filter, Calendar, User, Layers, Info, CheckCircle2, AlertOctagon, HelpCircle, 
  ChevronDown, ChevronUp, FileSpreadsheet, Hourglass
} from 'lucide-react';

export default function Dashboard() {
  const [reports, setReports] = useState([]);
  const [compliance, setCompliance] = useState(null);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  
  // Filter States
  const [selectedWeek, setSelectedWeek] = useState(getMonday(new Date()).toISOString().split('T')[0]);
  const [filterMember, setFilterMember] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // UI State
  const [loading, setLoading] = useState(true);
  const [expandedReportId, setExpandedReportId] = useState(null);

  // Helper to get Monday of a week
  function getMonday(d) {
    d = new Date(d);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  useEffect(() => {
    fetchInitData();
  }, []);

  useEffect(() => {
    fetchCompliance();
    fetchReports();
  }, [selectedWeek, filterMember, filterProject, filterStartDate, filterEndDate]);

  const fetchInitData = async () => {
    try {
      const token = localStorage.getItem('token');
      // Fetch projects
      const pRes = await fetch('/api/projects', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const pData = await pRes.json();
      if (pRes.ok) setProjects(pData);

      // Fetch team members
      const mRes = await fetch('/api/projects/members', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const mData = await mRes.json();
      if (mRes.ok) setMembers(mData);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCompliance = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/reports/compliance?week_start_date=${selectedWeek}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setCompliance(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      let query = `/api/reports/all?`;
      if (filterMember) query += `userId=${filterMember}&`;
      if (filterProject) query += `projectId=${filterProject}&`;
      if (filterStartDate) query += `startDate=${filterStartDate}&`;
      if (filterEndDate) query += `endDate=${filterEndDate}&`;

      const res = await fetch(query, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setReports(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleWeekChange = (e) => {
    const monday = getMonday(new Date(e.target.value)).toISOString().split('T')[0];
    setSelectedWeek(monday);
  };

  const toggleExpandReport = (id) => {
    if (expandedReportId === id) {
      setExpandedReportId(null);
    } else {
      setExpandedReportId(id);
    }
  };

  // --- CHART DATA PREPARATION ---
  
  // 1. Submission Status Breakdown (Pie Chart)
  const getStatusData = () => {
    if (!compliance) return [];
    return [
      { name: 'Submitted', value: compliance.submitted_count - reports.filter(r => r.week_start_date === selectedWeek && r.status === 'late').length },
      { name: 'Late', value: reports.filter(r => r.week_start_date === selectedWeek && r.status === 'late').length },
      { name: 'Pending', value: compliance.pending_count }
    ].filter(item => item.value > 0);
  };

  const STATUS_COLORS = ['#10b981', '#ef4444', '#f59e0b']; // Green, Red, Yellow

  // 2. Workload / hours distribution by Project (Bar Chart)
  const getProjectData = () => {
    const projectHours = {};
    reports.forEach(r => {
      if (r.hours_worked) {
        projectHours[r.project_name] = (projectHours[r.project_name] || 0) + r.hours_worked;
      }
    });

    return Object.keys(projectHours).map(name => ({
      name: name.length > 15 ? name.substring(0, 15) + '...' : name,
      Hours: projectHours[name]
    }));
  };

  // 3. Completion trend over time (Line Chart)
  const getTrendData = () => {
    // Group reports by week and count tasks completed
    const weeklyTasks = {};
    reports.forEach(r => {
      const completed = r.tasks_completed.length;
      weeklyTasks[r.week_start_date] = (weeklyTasks[r.week_start_date] || 0) + completed;
    });

    return Object.keys(weeklyTasks)
      .sort()
      .map(week => ({
        Week: week,
        'Tasks Completed': weeklyTasks[week]
      }));
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Manager Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          High-level compliance, workload metrics, and detailed team reports overview.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="filter-bar">
        <div className="filter-item">
          <label className="form-label" htmlFor="compliance-week"><Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Selected Week</label>
          <input
            id="compliance-week"
            type="date"
            className="form-control"
            value={selectedWeek}
            onChange={handleWeekChange}
          />
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-member"><User size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Team Member</label>
          <select
            id="filter-member"
            className="form-control"
            value={filterMember}
            onChange={(e) => setFilterMember(e.target.value)}
          >
            <option value="">All Team Members</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>{m.username}</option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-project"><Layers size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Project</label>
          <select
            id="filter-project"
            className="form-control"
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-start"><Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Date From</label>
          <input
            id="filter-start"
            type="date"
            className="form-control"
            value={filterStartDate}
            onChange={(e) => setFilterStartDate(e.target.value)}
          />
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-end"><Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Date To</label>
          <input
            id="filter-end"
            type="date"
            className="form-control"
            value={filterEndDate}
            onChange={(e) => setFilterEndDate(e.target.value)}
          />
        </div>
      </div>

      {/* Metrics Row */}
      {compliance && (
        <div className="metrics-grid">
          <div className="card metric-card">
            <div className="metric-icon" style={{ backgroundColor: 'var(--success-light)', color: 'var(--success)' }}>
              <CheckCircle2 size={24} />
            </div>
            <div className="metric-info">
              <h3>Reports Submitted</h3>
              <p>{compliance.submitted_count} / {compliance.total_team_members}</p>
            </div>
          </div>

          <div className="card metric-card">
            <div className="metric-icon" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
              <FileSpreadsheet size={24} />
            </div>
            <div className="metric-info">
              <h3>Compliance Rate</h3>
              <p>{compliance.compliance_rate}%</p>
            </div>
          </div>

          <div className="card metric-card">
            <div className="metric-icon" style={{ backgroundColor: 'var(--danger-light)', color: 'var(--danger)' }}>
              <AlertOctagon size={24} />
            </div>
            <div className="metric-info">
              <h3>Active Blockers</h3>
              <p>{compliance.open_blockers}</p>
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', marginBottom: '2.5rem' }}>
        {/* Workload by Project */}
        <div className="card" style={{ height: '320px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>Hours Distributed by Project</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            {getProjectData().length === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No hours logged.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getProjectData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={10} />
                  <YAxis stroke="var(--text-secondary)" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
                  <Bar dataKey="Hours" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Submission Compliance Pie */}
        <div className="card" style={{ height: '320px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>Submission Status for Week</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            {getStatusData().length === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No members found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={getStatusData()}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {getStatusData().map((entry, index) => {
                      let color = STATUS_COLORS[0]; // Green for Submitted
                      if (entry.name === 'Late') color = STATUS_COLORS[1]; // Red
                      if (entry.name === 'Pending') color = STATUS_COLORS[2]; // Yellow
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Tasks Trend Line */}
        <div className="card" style={{ height: '320px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>Tasks Completed Trend</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            {getTrendData().length === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No historical reports.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getTrendData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="Week" stroke="var(--text-secondary)" fontSize={10} />
                  <YAxis stroke="var(--text-secondary)" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
                  <Line type="monotone" dataKey="Tasks Completed" stroke="var(--accent)" strokeWidth={2.5} activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Main Reports feed */}
      <div className="dashboard-grid" style={{ gridTemplateColumns: '3fr 1fr', gap: '2rem' }}>
        {/* Reports Feed */}
        <div className="card">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Team Activity Feed</h3>

          {loading ? (
            <p>Loading team reports...</p>
          ) : reports.length === 0 ? (
            <p style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>No reports match the selected filters.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {reports.map((r) => {
                const isExpanded = expandedReportId === r.id;
                return (
                  <div 
                    key={r.id} 
                    style={{ 
                      border: '1px solid var(--border-color)', 
                      borderRadius: '8px', 
                      padding: '1rem',
                      backgroundColor: 'var(--bg-primary)'
                    }}
                  >
                    <div 
                      onClick={() => toggleExpandReport(r.id)}
                      style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        cursor: 'pointer' 
                      }}
                    >
                      <div>
                        <span style={{ fontWeight: '700', fontSize: '1.05rem', color: 'var(--primary)' }}>
                          {r.username}
                        </span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '10px' }}>
                          Week of {r.week_start_date}
                        </span>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          Project: <strong>{r.project_name}</strong> {r.hours_worked > 0 && `• Logged: ${r.hours_worked}h`}
                        </div>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span className={`badge badge-${r.status}`}>{r.status}</span>
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                    </div>

                    {isExpanded && (
                      <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px dashed var(--border-color)', animation: 'slideInUp 0.15s ease' }}>
                        <div className="report-details-grid">
                          <div>
                            <h5 style={{ fontWeight: '700', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={14} style={{ color: 'var(--success)' }} />
                              Tasks Completed
                            </h5>
                            <ul style={{ paddingLeft: '1.2rem', fontSize: '0.85rem' }}>
                              {r.tasks_completed.map((task, i) => (
                                <li key={i} style={{ marginBottom: '4px' }}>{task}</li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <h5 style={{ fontWeight: '700', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Hourglass size={14} style={{ color: 'var(--primary)' }} />
                              Planned for Next Week
                            </h5>
                            <ul style={{ paddingLeft: '1.2rem', fontSize: '0.85rem' }}>
                              {r.tasks_planned.map((plan, i) => (
                                <li key={i} style={{ marginBottom: '4px' }}>{plan}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {r.blockers.length > 0 && (
                          <div style={{ marginTop: '1rem' }}>
                            <h5 style={{ fontWeight: '700', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--danger)' }}>
                              <AlertOctagon size={14} />
                              Blockers & Challenges
                            </h5>
                            <ul style={{ paddingLeft: '1.2rem', fontSize: '0.85rem', color: 'var(--danger)' }}>
                              {r.blockers.map((b, i) => (
                                <li key={i} style={{ marginBottom: '4px' }}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {r.notes && (
                          <div style={{ marginTop: '1rem', fontSize: '0.85rem', backgroundColor: 'var(--bg-secondary)', padding: '0.5rem 0.75rem', borderRadius: '4px' }}>
                            <strong>Notes/Links:</strong> {r.notes}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Side Panel: Submission Grid Checklist */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1.25rem' }}>Submission Status</h3>
          {compliance && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {compliance.member_statuses.map(m => (
                <div 
                  key={m.userId} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    borderBottom: '1px solid var(--border-color)',
                    paddingBottom: '0.5rem'
                  }}
                >
                  <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>{m.username}</span>
                  <span className={`badge badge-${m.status}`} style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem' }}>
                    {m.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
