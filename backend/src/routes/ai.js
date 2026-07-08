const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

// POST /api/ai/chat (Manager Only)
router.post('/chat', authenticate, requireRole('manager'), async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    // 1. Fetch all reports from the last 4 weeks to compile context
    const reports = await db.all(`
      SELECT r.*, u.username, p.name as project_name
      FROM reports r
      JOIN users u ON r.user_id = u.id
      JOIN projects p ON r.project_id = p.id
      WHERE r.status != 'pending'
      ORDER BY r.week_start_date DESC
      LIMIT 30
    `);

    // Format reports for prompt context
    let contextString = 'WEEKLY REPORTS DATA:\n';
    reports.forEach((r) => {
      const completed = JSON.parse(r.tasks_completed || '[]');
      const planned = JSON.parse(r.tasks_planned || '[]');
      const blockers = JSON.parse(r.blockers || '[]');
      
      contextString += `\n- Team Member: ${r.username}
  Week Start: ${r.week_start_date}
  Project: ${r.project_name}
  Hours Worked: ${r.hours_worked}h
  Completed: ${completed.join(', ') || 'None'}
  Planned: ${planned.join(', ') || 'None'}
  Blockers: ${blockers.join(', ') || 'None'}
  Notes: ${r.notes || 'None'}
  Status: ${r.status}\n`;
    });

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      // 2a. Call Gemini API
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `You are the AI Team Assistant for a team dashboard.
Analyze the weekly reports database context provided below and answer the query concisely. 
Use clean markdown layout (bold text, lists). If details are not available, say "I don't have records for that".

${contextString}

Query: ${message}`
                  }
                ]
              }
            ],
            generationConfig: {
              maxOutputTokens: 1000,
              temperature: 0.2
            }
          })
        }
      );

      const data = await response.json();
      if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0]) {
        const reply = data.candidates[0].content.parts[0].text;
        return res.json({ reply, source: 'Gemini AI' });
      } else {
        console.error('Gemini API Error details:', data);
        throw new Error('Gemini API returned empty response');
      }
    } else {
      // 2b. Local Fallback Smart Parser
      const cleanMsg = message.toLowerCase();
      let reply = '';

      // Check for user-specific queries
      const members = await db.all("SELECT id, username FROM users WHERE role = 'team_member'");
      let targetedMember = null;
      for (const m of members) {
        if (cleanMsg.includes(m.username.toLowerCase())) {
          targetedMember = m;
          break;
        }
      }

      if (targetedMember) {
        const memberReports = reports.filter(r => r.username.toLowerCase() === targetedMember.username.toLowerCase());
        if (memberReports.length === 0) {
          reply = `I see you are asking about **${targetedMember.username}**, but they haven't submitted any weekly reports yet.`;
        } else {
          reply = `Here is a summary of the activity for **${targetedMember.username}** based on their recent submissions:\n\n`;
          memberReports.forEach(r => {
            const completed = JSON.parse(r.tasks_completed || '[]');
            const blockers = JSON.parse(r.blockers || '[]');
            reply += `* **Week of ${r.week_start_date} (${r.project_name} - ${r.hours_worked}h)**:\n`;
            reply += `  * *Completed*: ${completed.join(', ') || 'No tasks listed'}\n`;
            if (blockers.length > 0) {
              reply += `  * *Blockers*: ⚠️ ${blockers.join(', ')}\n`;
            }
          });
        }
      } 
      // Check for blockers
      else if (cleanMsg.includes('blocker') || cleanMsg.includes('challenge') || cleanMsg.includes('stuck')) {
        const reportsWithBlockers = reports.filter(r => {
          const b = JSON.parse(r.blockers || '[]');
          return b.length > 0;
        });

        if (reportsWithBlockers.length === 0) {
          reply = `🎉 Great news! There are currently **no open blockers** reported by any team members in the recent reports.`;
        } else {
          reply = `Here are the currently reported **team blockers & challenges**:\n\n`;
          reportsWithBlockers.forEach(r => {
            const blockers = JSON.parse(r.blockers || '[]');
            reply += `* **${r.username}** (Week of ${r.week_start_date}, Project: *${r.project_name}*):\n`;
            blockers.forEach(b => {
              reply += `  * ⚠️ *${b}*\n`;
            });
          });
        }
      } 
      // General summary / status
      else if (cleanMsg.includes('summary') || cleanMsg.includes('summarize') || cleanMsg.includes('overview') || cleanMsg.includes('work') || cleanMsg.includes('do')) {
        const uniqueProjects = [...new Set(reports.map(r => r.project_name))];
        const totalHours = reports.reduce((acc, r) => acc + r.hours_worked, 0);
        const openBlockersCount = reports.reduce((acc, r) => acc + JSON.parse(r.blockers || '[]').length, 0);

        reply = `### Weekly Team Summary (Local Simulated AI Analysis)
* **Active Projects**: ${uniqueProjects.join(', ') || 'None'}
* **Total Logged Hours**: ${totalHours} hours
* **Outstanding Blockers**: ${openBlockersCount} reported items

**Key Tasks Completed Recently:**\n`;
        
        let taskCount = 0;
        reports.forEach(r => {
          const completed = JSON.parse(r.tasks_completed || '[]');
          completed.forEach(task => {
            if (taskCount < 6) {
              reply += `* **${r.username}**: ${task} (*${r.project_name}*)\n`;
              taskCount++;
            }
          });
        });

        reply += `\n*Note: To enable full conversational AI Q&A, set the \`GEMINI_API_KEY\` in your environment variable settings.*`;
      } 
      // Default conversational response
      else {
        reply = `Hello! I am your Team Dashboard Assistant. 

You can ask me questions such as:
1. *"What is the summary of work for last week?"*
2. *"Are there any blockers facing the team?"*
3. *"What did Alice work on?"*

*To unlock unrestricted natural language analysis, please configure your \`GEMINI_API_KEY\`.*`;
      }

      // Add a slight delay to simulate AI thinking
      await new Promise(resolve => setTimeout(resolve, 600));

      return res.json({ reply, source: 'Smart Fallback Engine' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI Assistant failed to generate response' });
  }
});

module.exports = router;
