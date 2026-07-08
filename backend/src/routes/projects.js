const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

// Get all projects
router.get('/', authenticate, async (req, res) => {
  try {
    const projects = await db.all('SELECT * FROM projects ORDER BY name ASC');
    
    // For each project, fetch assigned users
    const enrichedProjects = await Promise.all(
      projects.map(async (p) => {
        const users = await db.all(
          `SELECT u.id, u.username FROM users u
           JOIN user_projects up ON u.id = up.user_id
           WHERE up.project_id = ?`,
          [p.id]
        );
        return { ...p, assigned_users: users };
      })
    );
    
    res.json(enrichedProjects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error fetching projects' });
  }
});

// Create a new project (Manager Only)
router.post('/', authenticate, requireRole('manager'), async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  try {
    const result = await db.run(
      'INSERT INTO projects (name, description) VALUES (?, ?)',
      [name, description || '']
    );
    res.status(201).json({
      id: result.lastID,
      name,
      description: description || '',
      assigned_users: []
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ error: 'Project with this name already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error creating project' });
  }
});

// Update project (Manager Only)
router.put('/:id', authenticate, requireRole('manager'), async (req, res) => {
  const { name, description } = req.body;
  const projectId = req.params.id;

  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  try {
    await db.run(
      'UPDATE projects SET name = ?, description = ? WHERE id = ?',
      [name, description || '', projectId]
    );
    res.json({ id: parseInt(projectId), name, description });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error updating project' });
  }
});

// Delete project (Manager Only)
router.delete('/:id', authenticate, requireRole('manager'), async (req, res) => {
  const projectId = req.params.id;
  try {
    await db.run('DELETE FROM projects WHERE id = ?', [projectId]);
    res.json({ message: 'Project deleted successfully', id: parseInt(projectId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error deleting project' });
  }
});

// Assign team members to project (Manager Only)
router.post('/:id/assign', authenticate, requireRole('manager'), async (req, res) => {
  const projectId = req.params.id;
  const { userIds } = req.body; // Array of user IDs

  if (!Array.isArray(userIds)) {
    return res.status(400).json({ error: 'userIds must be an array of user IDs' });
  }

  try {
    // Delete existing assignments for this project
    await db.run('DELETE FROM user_projects WHERE project_id = ?', [projectId]);

    // Insert new assignments
    for (const userId of userIds) {
      await db.run(
        'INSERT OR IGNORE INTO user_projects (user_id, project_id) VALUES (?, ?)',
        [userId, projectId]
      );
    }

    res.json({ message: 'Team members assigned successfully', projectId: parseInt(projectId), userIds });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error assigning team members' });
  }
});

// Fetch all team members list (Manager Only)
router.get('/members', authenticate, requireRole('manager'), async (req, res) => {
  try {
    const members = await db.all("SELECT id, username FROM users WHERE role = 'team_member' ORDER BY username ASC");
    res.json(members);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error fetching team members' });
  }
});

module.exports = router;
