import React, { useState, useEffect } from 'react';
import { Layers, Plus, Trash2, Edit, Users, CheckCircle, X, Shield } from 'lucide-react';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);

  // Assignment Modal/View
  const [activeProjectForAssign, setActiveProjectForAssign] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  useEffect(() => {
    fetchProjects();
    fetchMembers();
  }, []);

  const fetchProjects = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/projects', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setProjects(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/projects/members', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setMembers(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name) return;

    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const url = editingId ? `/api/projects/${editingId}` : '/api/projects';
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, description })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(editingId ? 'Project updated successfully!' : 'Project created successfully!');
        setName('');
        setDescription('');
        setEditingId(null);
        fetchProjects();
      } else {
        setError(data.error || 'Operation failed');
      }
    } catch (err) {
      setError('Connection failed.');
    }
  };

  const handleEditClick = (p) => {
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description || '');
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project? All associated reports will be deleted.')) return;

    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setSuccess('Project deleted successfully!');
        fetchProjects();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to delete project');
      }
    } catch (err) {
      setError('Connection failed.');
    }
  };

  const openAssignModal = (project) => {
    setActiveProjectForAssign(project);
    setSelectedUserIds(project.assigned_users.map(u => u.id));
  };

  const closeAssignModal = () => {
    setActiveProjectForAssign(null);
    setSelectedUserIds([]);
  };

  const handleToggleUser = (userId) => {
    if (selectedUserIds.includes(userId)) {
      setSelectedUserIds(selectedUserIds.filter(id => id !== userId));
    } else {
      setSelectedUserIds([...selectedUserIds, userId]);
    }
  };

  const handleSaveAssignments = async () => {
    if (!activeProjectForAssign) return;

    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/projects/${activeProjectForAssign.id}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userIds: selectedUserIds })
      });

      if (response.ok) {
        setSuccess('Assigned users updated successfully!');
        closeAssignModal();
        fetchProjects();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to assign users');
      }
    } catch (err) {
      setError('Connection failed.');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Project Settings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Create client scopes, categories, and manage project-to-member associations.
        </p>
      </div>

      {error && <div className="alert alert-danger"><span>⚠️ {error}</span></div>}
      {success && <div className="alert alert-success"><span>🎉 {success}</span></div>}

      <div className="dashboard-grid">
        {/* Project Form */}
        <div>
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Shield size={20} style={{ color: 'var(--primary)' }} />
              {editingId ? 'Edit Project Details' : 'Add New Project'}
            </h3>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="p-name">Project Name</label>
                <input
                  id="p-name"
                  type="text"
                  placeholder="e.g. Marketing Site Redesign"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="p-desc">Description</label>
                <textarea
                  id="p-desc"
                  rows="3"
                  placeholder="Summarize the project deliverables..."
                  className="form-control"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                ></textarea>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  <Plus size={16} />
                  {editingId ? 'Update Project' : 'Create Project'}
                </button>
                {editingId && (
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => {
                      setEditingId(null);
                      setName('');
                      setDescription('');
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Project List */}
        <div>
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Active Project List</h3>

            {loading ? (
              <p>Loading projects...</p>
            ) : projects.length === 0 ? (
              <p style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>No projects configured yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {projects.map((p) => (
                  <div 
                    key={p.id} 
                    style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: '700' }}>{p.name}</h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {p.description || 'No description provided'}
                        </p>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button 
                          className="btn btn-secondary btn-sm" 
                          onClick={() => openAssignModal(p)}
                          title="Assign Team Members"
                          style={{ padding: '0.4rem' }}
                        >
                          <Users size={14} />
                        </button>
                        <button 
                          className="btn btn-secondary btn-sm" 
                          onClick={() => handleEditClick(p)}
                          title="Edit Details"
                          style={{ padding: '0.4rem' }}
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          className="btn btn-danger btn-sm" 
                          onClick={() => handleDeleteClick(p.id)}
                          title="Delete Project"
                          style={{ padding: '0.4rem' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Assigned Users list */}
                    <div style={{ marginTop: '0.5rem', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', alignSelf: 'center' }}>Assigned:</span>
                      {p.assigned_users.length === 0 ? (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>None</span>
                      ) : (
                        p.assigned_users.map(u => (
                          <span 
                            key={u.id} 
                            style={{ 
                              fontSize: '0.75rem', 
                              backgroundColor: 'var(--primary-light)', 
                              color: 'var(--primary)', 
                              padding: '0.15rem 0.5rem', 
                              borderRadius: '4px',
                              fontWeight: '500'
                            }}
                          >
                            {u.username}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assignment Modal (Overlay) */}
      {activeProjectForAssign && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(4px)'
        }}>
          <div className="card" style={{ width: '400px', maxWidth: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem' }}>Assign Team Members</h3>
              <button 
                onClick={closeAssignModal}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                <X size={20} />
              </button>
            </div>
            
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Select which members should be assigned to <strong>{activeProjectForAssign.name}</strong>.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto', padding: '0.25rem' }}>
              {members.map(member => (
                <label 
                  key={member.id} 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '10px', 
                    padding: '0.5rem', 
                    borderRadius: '6px',
                    backgroundColor: 'var(--bg-primary)',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedUserIds.includes(member.id)}
                    onChange={() => handleToggleUser(member.id)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                  />
                  <span style={{ fontSize: '0.95rem', fontWeight: '500' }}>{member.username}</span>
                </label>
              ))}
              {members.length === 0 && (
                <p style={{ fontStyle: 'italic', fontSize: '0.9rem', color: 'var(--text-muted)' }}>No team members available.</p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary btn-sm" onClick={closeAssignModal}>
                Cancel
              </button>
              <button className="btn btn-primary btn-sm" onClick={handleSaveAssignments}>
                <CheckCircle size={14} />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
