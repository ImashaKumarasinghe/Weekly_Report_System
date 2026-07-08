const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

// Get own report history (Team Member)
router.get('/my', authenticate, async (req, res) => {
  try {
    const reports = await db.all(
      `SELECT r.*, p.name as project_name, p.description as project_description 
       FROM reports r
       JOIN projects p ON r.project_id = p.id
       WHERE r.user_id = ?
       ORDER BY r.week_start_date DESC, r.created_at DESC`,
      [req.user.id]
    );

    // Parse JSON lists
    const parsedReports = reports.map(r => ({
      ...r,
      tasks_completed: JSON.parse(r.tasks_completed || '[]'),
      tasks_planned: JSON.parse(r.tasks_planned || '[]'),
      blockers: JSON.parse(r.blockers || '[]')
    }));

    res.json(parsedReports);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error fetching own report history' });
  }
});

// Helper to determine status based on week start date
function getSubmissionStatus(week_start_date, isDraft) {
  if (isDraft) return 'pending';

  // Deadline: Friday 18:00 of the report week
  const weekStart = new Date(week_start_date);
  const deadline = new Date(weekStart);
  deadline.setDate(deadline.getDate() + 4); // Friday
  deadline.setHours(18, 0, 0, 0); // 18:00 Friday

  const now = new Date();
  return now > deadline ? 'late' : 'submitted';
}

// Create/Submit new weekly report (Team Member)
router.post('/', authenticate, async (req, res) => {
  const {
    week_start_date,
    project_id,
    tasks_completed,
    tasks_planned,
    blockers,
    hours_worked,
    notes,
    isDraft // boolean flag
  } = req.body;

  if (!week_start_date || !project_id || !tasks_completed || !tasks_planned) {
    return res.status(400).json({ error: 'Week range, project, tasks completed, and planned tasks are required' });
  }

  const status = getSubmissionStatus(week_start_date, isDraft);
  const submitted_at = isDraft ? null : new Date().toISOString();

  try {
    // Check if report already exists for this user, project, and week to prevent duplicates
    const existing = await db.get(
      'SELECT id FROM reports WHERE user_id = ? AND project_id = ? AND week_start_date = ?',
      [req.user.id, project_id, week_start_date]
    );

    if (existing) {
      return res.status(400).json({ error: 'A report for this project and week already exists. Please edit the existing report.' });
    }

    const result = await db.run(
      `INSERT INTO reports 
       (user_id, project_id, week_start_date, tasks_completed, tasks_planned, blockers, hours_worked, notes, status, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        project_id,
        week_start_date,
        JSON.stringify(tasks_completed),
        JSON.stringify(tasks_planned),
        JSON.stringify(blockers || []),
        hours_worked || 0,
        notes || '',
        status,
        submitted_at
      ]
    );

    res.status(201).json({
      id: result.lastID,
      user_id: req.user.id,
      project_id,
      week_start_date,
      tasks_completed,
      tasks_planned,
      blockers: blockers || [],
      hours_worked: hours_worked || 0,
      notes: notes || '',
      status,
      submitted_at
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error saving weekly report' });
  }
});

// Edit existing report (Team Member)
router.put('/:id', authenticate, async (req, res) => {
  const reportId = req.params.id;
  const {
    week_start_date,
    project_id,
    tasks_completed,
    tasks_planned,
    blockers,
    hours_worked,
    notes,
    isDraft
  } = req.body;

  try {
    // Ensure report belongs to user
    const report = await db.get('SELECT * FROM reports WHERE id = ?', [reportId]);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (report.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized: cannot edit reports of other members' });
    }

    // Determine status (if it was a draft and is now being submitted, check deadline)
    let newStatus = report.status;
    let submittedAt = report.submitted_at;

    if (report.status === 'pending' && !isDraft) {
      newStatus = getSubmissionStatus(week_start_date || report.week_start_date, false);
      submittedAt = new Date().toISOString();
    } else if (isDraft) {
      newStatus = 'pending';
      submittedAt = null;
    }

    await db.run(
      `UPDATE reports SET
        week_start_date = COALESCE(?, week_start_date),
        project_id = COALESCE(?, project_id),
        tasks_completed = COALESCE(?, tasks_completed),
        tasks_planned = COALESCE(?, tasks_planned),
        blockers = COALESCE(?, blockers),
        hours_worked = COALESCE(?, hours_worked),
        notes = COALESCE(?, notes),
        status = ?,
        submitted_at = ?
       WHERE id = ?`,
      [
        week_start_date,
        project_id,
        tasks_completed ? JSON.stringify(tasks_completed) : null,
        tasks_planned ? JSON.stringify(tasks_planned) : null,
        blockers ? JSON.stringify(blockers) : null,
        hours_worked,
        notes,
        newStatus,
        submittedAt,
        reportId
      ]
    );

    res.json({
      message: 'Report updated successfully',
      id: parseInt(reportId),
      status: newStatus
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error updating report' });
  }
});

// Get all reports (Manager Only) with filtering
router.get('/all', authenticate, requireRole('manager'), async (req, res) => {
  const { userId, projectId, startDate, endDate } = req.query;

  let query = `
    SELECT r.*, u.username, p.name as project_name
    FROM reports r
    JOIN users u ON r.user_id = u.id
    JOIN projects p ON r.project_id = p.id
    WHERE 1=1
  `;
  const params = [];

  if (userId) {
    query += ' AND r.user_id = ?';
    params.push(userId);
  }

  if (projectId) {
    query += ' AND r.project_id = ?';
    params.push(projectId);
  }

  if (startDate) {
    query += ' AND r.week_start_date >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND r.week_start_date <= ?';
    params.push(endDate);
  }

  query += ' ORDER BY r.week_start_date DESC, u.username ASC';

  try {
    const reports = await db.all(query, params);
    const parsedReports = reports.map(r => ({
      ...r,
      tasks_completed: JSON.parse(r.tasks_completed || '[]'),
      tasks_planned: JSON.parse(r.tasks_planned || '[]'),
      blockers: JSON.parse(r.blockers || '[]')
    }));
    res.json(parsedReports);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error fetching team reports' });
  }
});

// Get compliance and summary metrics (Manager Only)
router.get('/compliance', authenticate, requireRole('manager'), async (req, res) => {
  const { week_start_date } = req.query;
  if (!week_start_date) {
    return res.status(400).json({ error: 'week_start_date is required' });
  }

  try {
    // 1. Get list of all active team members
    const teamMembers = await db.all("SELECT id, username FROM users WHERE role = 'team_member'");
    const totalMembers = teamMembers.length;

    // 2. Get reports submitted for this specific week
    const reports = await db.all(
      `SELECT r.*, u.username, p.name as project_name 
       FROM reports r
       JOIN users u ON r.user_id = u.id
       JOIN projects p ON r.project_id = p.id
       WHERE r.week_start_date = ?`,
      [week_start_date]
    );

    // Calculate compliance metrics
    const submittedUsers = new Set(reports.filter(r => r.status !== 'pending').map(r => r.user_id));
    const submittedCount = submittedUsers.size;
    const pendingCount = totalMembers - submittedCount;
    const complianceRate = totalMembers > 0 ? Math.round((submittedCount / totalMembers) * 100) : 100;

    // Track submission status by team member
    const memberStatuses = teamMembers.map(member => {
      const memberReports = reports.filter(r => r.user_id === member.id);
      let status = 'pending';
      let submittedAt = null;

      if (memberReports.length > 0) {
        // If there's a non-pending report, it is submitted
        const finalReport = memberReports.find(r => r.status !== 'pending');
        if (finalReport) {
          status = finalReport.status; // 'submitted' or 'late'
          submittedAt = finalReport.submitted_at;
        } else {
          status = 'pending';
        }
      }

      return {
        userId: member.id,
        username: member.username,
        status,
        submitted_at: submittedAt
      };
    });

    // 3. Count total open blockers for this week across team
    let openBlockers = 0;
    reports.forEach(r => {
      const blockers = JSON.parse(r.blockers || '[]');
      openBlockers += blockers.length;
    });

    res.json({
      week_start_date,
      total_team_members: totalMembers,
      submitted_count: submittedCount,
      pending_count: pendingCount,
      compliance_rate: complianceRate,
      open_blockers: openBlockers,
      member_statuses: memberStatuses
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error computing compliance metrics' });
  }
});

module.exports = router;
