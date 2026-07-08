const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, '../weekly_reports_db.json');

// In-memory data store
let data = {
  users: [],
  projects: [],
  reports: [],
  user_projects: []
};

// Load database from file
function loadDb() {
  if (fs.existsSync(dbPath)) {
    try {
      const fileData = fs.readFileSync(dbPath, 'utf8');
      data = JSON.parse(fileData);
    } catch (err) {
      console.error('Error reading database file, starting fresh:', err);
    }
  }
}

// Persist database to file
function saveDb() {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving database file:', err);
  }
}

// SQL Mock Interfaces to match previous SQLite implementation
async function get(sql, params = []) {
  loadDb();
  const cleanSql = sql.replace(/\s+/g, ' ').trim();

  // 1. SELECT COUNT(*) as count FROM users
  if (cleanSql.includes('SELECT COUNT(*) as count FROM users')) {
    return { count: data.users.length };
  }

  // 2. SELECT * FROM users WHERE username = ?
  if (cleanSql.includes('FROM users WHERE username = ?')) {
    const user = data.users.find(u => u.username === params[0]);
    return user || null;
  }

  // 3. SELECT id, username, role, created_at FROM users WHERE id = ?
  if (cleanSql.includes('FROM users WHERE id = ?')) {
    const user = data.users.find(u => u.id === params[0]);
    if (!user) return null;
    return { id: user.id, username: user.username, role: user.role, created_at: user.created_at };
  }

  // 4. SELECT id FROM reports WHERE user_id = ? AND project_id = ? AND week_start_date = ?
  if (cleanSql.includes('SELECT id FROM reports WHERE user_id = ? AND project_id = ? AND week_start_date = ?')) {
    const report = data.reports.find(r => 
      r.user_id === params[0] && 
      r.project_id === params[1] && 
      r.week_start_date === params[2]
    );
    return report ? { id: report.id } : null;
  }

  // 5. SELECT * FROM reports WHERE id = ?
  if (cleanSql.includes('FROM reports WHERE id = ?')) {
    const report = data.reports.find(r => r.id === params[0]);
    return report || null;
  }

  console.warn('MockDB: Unhandled GET query:', cleanSql, params);
  return null;
}

async function all(sql, params = []) {
  loadDb();
  const cleanSql = sql.replace(/\s+/g, ' ').trim();

  // 1. SELECT * FROM projects ORDER BY name ASC
  if (cleanSql.includes('FROM projects ORDER BY name ASC')) {
    return [...data.projects].sort((a, b) => a.name.localeCompare(b.name));
  }

  // 2. SELECT id, username FROM users WHERE role = 'team_member' ORDER BY username ASC
  if (cleanSql.includes("role = 'team_member'") && cleanSql.includes('ORDER BY username ASC')) {
    return data.users
      .filter(u => u.role === 'team_member')
      .map(u => ({ id: u.id, username: u.username }))
      .sort((a, b) => a.username.localeCompare(b.username));
  }

  // 3. SELECT u.id, u.username FROM users u JOIN user_projects up ON u.id = up.user_id WHERE up.project_id = ?
  if (cleanSql.includes('JOIN user_projects up') && cleanSql.includes('up.project_id = ?')) {
    const projectId = params[0];
    const userIds = data.user_projects
      .filter(up => up.project_id === projectId)
      .map(up => up.user_id);
    return data.users
      .filter(u => userIds.includes(u.id))
      .map(u => ({ id: u.id, username: u.username }));
  }

  // 4. SELECT r.*, p.name as project_name, p.description as project_description FROM reports r JOIN projects p ON r.project_id = p.id WHERE r.user_id = ? ORDER BY r.week_start_date DESC, r.created_at DESC
  if (cleanSql.includes('FROM reports r JOIN projects p') && cleanSql.includes('WHERE r.user_id = ?')) {
    const userId = params[0];
    const userReports = data.reports.filter(r => r.user_id === userId);
    
    const enriched = userReports.map(r => {
      const p = data.projects.find(proj => proj.id === r.project_id);
      return {
        ...r,
        project_name: p ? p.name : 'Unknown Project',
        project_description: p ? p.description : ''
      };
    });

    // Sort by week_start_date desc, created_at desc
    return enriched.sort((a, b) => {
      const dateCompare = b.week_start_date.localeCompare(a.week_start_date);
      if (dateCompare !== 0) return dateCompare;
      return b.created_at.localeCompare(a.created_at);
    });
  }

  // 5. SELECT r.*, u.username, p.name as project_name FROM reports r JOIN users u ON r.user_id = u.id JOIN projects p ON r.project_id = p.id ... (Reports filters for manager)
  if (cleanSql.includes('FROM reports r JOIN users u ON r.user_id = u.id JOIN projects p ON r.project_id = p.id')) {
    let filtered = data.reports.map(r => {
      const u = data.users.find(user => user.id === r.user_id);
      const p = data.projects.find(proj => proj.id === r.project_id);
      return {
        ...r,
        username: u ? u.username : 'Unknown User',
        project_name: p ? p.name : 'Unknown Project'
      };
    });

    // Dynamically apply parameters based on the query structure
    // Match route query params in auth.js & reports.js
    // If it contains week_start_date check
    if (cleanSql.includes('r.week_start_date = ?')) {
      const weekDate = params[0];
      filtered = filtered.filter(r => r.week_start_date === weekDate);
    } else {
      // General filters
      let paramIdx = 0;
      if (cleanSql.includes('r.user_id = ?')) {
        const uid = params[paramIdx++];
        filtered = filtered.filter(r => r.user_id === parseInt(uid));
      }
      if (cleanSql.includes('r.project_id = ?')) {
        const pid = params[paramIdx++];
        filtered = filtered.filter(r => r.project_id === parseInt(pid));
      }
      if (cleanSql.includes('r.week_start_date >= ?')) {
        const start = params[paramIdx++];
        filtered = filtered.filter(r => r.week_start_date >= start);
      }
      if (cleanSql.includes('r.week_start_date <= ?')) {
        const end = params[paramIdx++];
        filtered = filtered.filter(r => r.week_start_date <= end);
      }
    }

    // Sort: week_start_date DESC, username ASC
    return filtered.sort((a, b) => {
      const dateCompare = b.week_start_date.localeCompare(a.week_start_date);
      if (dateCompare !== 0) return dateCompare;
      return a.username.localeCompare(b.username);
    });
  }

  console.warn('MockDB: Unhandled ALL query:', cleanSql, params);
  return [];
}

async function run(sql, params = []) {
  loadDb();
  const cleanSql = sql.replace(/\s+/g, ' ').trim();
  const result = { lastID: null, changes: 0 };

  // 1. INSERT INTO users
  if (cleanSql.includes('INSERT INTO users')) {
    const newId = data.users.length > 0 ? Math.max(...data.users.map(u => u.id)) + 1 : 1;
    const newUser = {
      id: newId,
      username: params[0],
      password_hash: params[1],
      role: params[2],
      created_at: new Date().toISOString()
    };
    data.users.push(newUser);
    result.lastID = newId;
    result.changes = 1;
    saveDb();
    return result;
  }

  // 2. INSERT INTO projects
  if (cleanSql.includes('INSERT INTO projects')) {
    // Check unique constraint
    const existing = data.projects.find(p => p.name === params[0]);
    if (existing) {
      const err = new Error('UNIQUE constraint failed: projects.name');
      err.message = 'UNIQUE constraint failed';
      throw err;
    }
    const newId = data.projects.length > 0 ? Math.max(...data.projects.map(p => p.id)) + 1 : 1;
    const newProj = {
      id: newId,
      name: params[0],
      description: params[1],
      created_at: new Date().toISOString()
    };
    data.projects.push(newProj);
    result.lastID = newId;
    result.changes = 1;
    saveDb();
    return result;
  }

  // 3. UPDATE projects SET name = ?, description = ? WHERE id = ?
  if (cleanSql.includes('UPDATE projects SET')) {
    const id = parseInt(params[2]);
    const proj = data.projects.find(p => p.id === id);
    if (proj) {
      proj.name = params[0];
      proj.description = params[1];
      result.changes = 1;
      saveDb();
    }
    return result;
  }

  // 4. DELETE FROM projects WHERE id = ?
  if (cleanSql.includes('DELETE FROM projects WHERE id = ?')) {
    const id = parseInt(params[0]);
    data.projects = data.projects.filter(p => p.id !== id);
    // Cascade delete reports
    data.reports = data.reports.filter(r => r.project_id !== id);
    // Cascade delete assignments
    data.user_projects = data.user_projects.filter(up => up.project_id !== id);
    result.changes = 1;
    saveDb();
    return result;
  }

  // 5. DELETE FROM user_projects WHERE project_id = ?
  if (cleanSql.includes('DELETE FROM user_projects WHERE project_id = ?')) {
    const pid = parseInt(params[0]);
    data.user_projects = data.user_projects.filter(up => up.project_id !== pid);
    result.changes = 1;
    saveDb();
    return result;
  }

  // 6. INSERT OR IGNORE INTO user_projects
  if (cleanSql.includes('INSERT OR IGNORE INTO user_projects')) {
    const uid = parseInt(params[0]);
    const pid = parseInt(params[1]);
    const exists = data.user_projects.some(up => up.user_id === uid && up.project_id === pid);
    if (!exists) {
      data.user_projects.push({ user_id: uid, project_id: pid });
      result.changes = 1;
      saveDb();
    }
    return result;
  }

  // 7. INSERT INTO reports
  if (cleanSql.includes('INSERT INTO reports')) {
    // Check existing report for same user, project, week to replicate sqlite logic
    const userId = params[0];
    const projectId = params[1];
    const weekStart = params[2];
    const exists = data.reports.some(r => r.user_id === userId && r.project_id === projectId && r.week_start_date === weekStart);
    if (exists) {
      throw new Error('A report for this project and week already exists.');
    }

    const newId = data.reports.length > 0 ? Math.max(...data.reports.map(r => r.id)) + 1 : 1;
    const newReport = {
      id: newId,
      user_id: params[0],
      project_id: params[1],
      week_start_date: params[2],
      tasks_completed: params[3],
      tasks_planned: params[4],
      blockers: params[5],
      hours_worked: params[6],
      notes: params[7],
      status: params[8],
      submitted_at: params[9],
      created_at: new Date().toISOString()
    };
    data.reports.push(newReport);
    result.lastID = newId;
    result.changes = 1;
    saveDb();
    return result;
  }

  // 8. UPDATE reports SET (with COALESCE or dynamic fields)
  if (cleanSql.includes('UPDATE reports SET')) {
    const id = parseInt(params[9]); // The report ID is the last param in reports.js PUT route
    const report = data.reports.find(r => r.id === id);
    if (report) {
      if (params[0] !== null) report.week_start_date = params[0];
      if (params[1] !== null) report.project_id = params[1];
      if (params[2] !== null) report.tasks_completed = params[2];
      if (params[3] !== null) report.tasks_planned = params[3];
      if (params[4] !== null) report.blockers = params[4];
      if (params[5] !== null) report.hours_worked = params[5];
      if (params[6] !== null) report.notes = params[6];
      report.status = params[7];
      report.submitted_at = params[8];
      
      result.changes = 1;
      saveDb();
    }
    return result;
  }

  console.warn('MockDB: Unhandled RUN query:', cleanSql, params);
  return result;
}

async function initDb() {
  loadDb();

  // Seed default data if database is empty
  if (data.users.length === 0) {
    console.log('Seeding pure JSON database with default team records...');
    
    // Hash passwords
    const salt = await bcrypt.genSalt(10);
    const managerHash = await bcrypt.hash('manager123', salt);
    const aliceHash = await bcrypt.hash('alice123', salt);
    const bobHash = await bcrypt.hash('bob123', salt);

    // Seed Users
    data.users = [
      { id: 1, username: 'manager', password_hash: managerHash, role: 'manager', created_at: new Date().toISOString() },
      { id: 2, username: 'alice', password_hash: aliceHash, role: 'team_member', created_at: new Date().toISOString() },
      { id: 3, username: 'bob', password_hash: bobHash, role: 'team_member', created_at: new Date().toISOString() }
    ];

    // Seed Projects
    data.projects = [
      { id: 1, name: 'Client Portal Delivery', description: 'Implementation of client facing interface and data reporting', created_at: new Date().toISOString() },
      { id: 2, name: 'Internal R&D AI Tool', description: 'R&D on AI-driven team dashboard automation', created_at: new Date().toISOString() },
      { id: 3, name: 'Marketing Website Redesign', description: 'Improving website landing page and SEO optimization', created_at: new Date().toISOString() },
      { id: 4, name: 'Database Migration', description: 'Migrating main production databases to cloud platform', created_at: new Date().toISOString() }
    ];

    // Assign users to projects
    data.user_projects = [
      { user_id: 2, project_id: 1 },
      { user_id: 2, project_id: 2 },
      { user_id: 3, project_id: 3 },
      { user_id: 3, project_id: 4 }
    ];

    // Seed Reports (Week of 2026-06-22)
    data.reports = [
      {
        id: 1,
        user_id: 2,
        project_id: 1,
        week_start_date: '2026-06-22',
        tasks_completed: JSON.stringify(['Completed core page layout and CSS variables', 'Set up Git hooks and lint configurations']),
        tasks_planned: JSON.stringify(['Integrate JSON Web Token auth endpoints', 'Set up SQL schema scripts']),
        blockers: JSON.stringify(['Staging API was unstable on Tuesday afternoon, resolved by DevOps']),
        hours_worked: 35.5,
        notes: 'Collaborated closely with Bob on marketing layout styles.',
        status: 'submitted',
        submitted_at: '2026-06-26T16:45:00.000Z',
        created_at: new Date().toISOString()
      },
      {
        id: 2,
        user_id: 3,
        project_id: 3,
        week_start_date: '2026-06-22',
        tasks_completed: JSON.stringify(['Drafted copywriting outline for landing page', 'Updated SEO keyword list']),
        tasks_planned: JSON.stringify(['Run initial A/B test with user groups', 'Finalize logo assets']),
        blockers: JSON.stringify(['Awaiting legal approval for new marketing logo design']),
        hours_worked: 24.0,
        notes: 'Design feedback pending.',
        status: 'submitted',
        submitted_at: '2026-06-28T10:20:00.000Z',
        created_at: new Date().toISOString()
      },
      {
        id: 3,
        user_id: 2,
        project_id: 2,
        week_start_date: '2026-06-29',
        tasks_completed: JSON.stringify(['Created React charts dynamically using Recharts library', 'Implemented backend auth checking']),
        tasks_planned: JSON.stringify(['Work on AI RAG prompts', 'Run manual validation routines']),
        blockers: JSON.stringify([]),
        hours_worked: 39.0,
        notes: 'Vite build passes locally with no warning outputs.',
        status: 'submitted',
        submitted_at: '2026-07-03T15:30:00.000Z',
        created_at: new Date().toISOString()
      }
    ];

    saveDb();
    console.log('Pure JSON database seeding completed successfully.');
  }
}

module.exports = {
  get,
  all,
  run,
  initDb
};
