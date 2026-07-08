const fs = require('fs');

async function runTests() {
  console.log('🧪 Starting Backend API Automated Verification Tests...');
  const BASE_URL = 'http://localhost:5000/api';
  
  let aliceToken = '';
  let managerToken = '';
  let projectId = 0;
  let reportId = 0;

  try {
    // 1. Auth Test: Log in as Team Member (Alice)
    console.log('\n1. Testing Auth Endpoints...');
    const aliceRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'alice123' })
    });
    
    if (aliceRes.status !== 200) throw new Error('Alice login failed');
    const aliceData = await aliceRes.json();
    aliceToken = aliceData.token;
    console.log('✅ Alice Login Successful! Token received.');

    // 2. Auth Test: Log in as Manager
    const managerRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'manager', password: 'manager123' })
    });
    
    if (managerRes.status !== 200) throw new Error('Manager login failed');
    const managerData = await managerRes.json();
    managerToken = managerData.token;
    console.log('✅ Manager Login Successful! Token received.');

    // 3. Project Creation Test: (Manager role check)
    console.log('\n2. Testing Project CRUD and Assign Endpoints...');
    const newProjRes = await fetch(`${BASE_URL}/projects`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${managerToken}`
      },
      body: JSON.stringify({ name: 'Mobile App Verification', description: 'Testing backend project CRUD routing' })
    });

    if (newProjRes.status !== 201) throw new Error('Manager failed to create project');
    const newProj = await newProjRes.json();
    projectId = newProj.id;
    console.log(`✅ Manager successfully created project "${newProj.name}" (ID: ${projectId})`);

    // 4. Role Authorization Guard Test: (Alice should fail creating a project)
    const badProjRes = await fetch(`${BASE_URL}/projects`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${aliceToken}`
      },
      body: JSON.stringify({ name: 'Unauthorized Project' })
    });
    if (badProjRes.status === 403) {
      console.log('✅ Role Authorization Guard blocked team member from creating project (Expected 403)');
    } else {
      throw new Error(`Auth guard failed! Received status: ${badProjRes.status}`);
    }

    // 5. Reports Submission: Alice submits a new report for current week
    console.log('\n3. Testing Reports Submission...');
    const reportBody = {
      week_start_date: '2026-07-06',
      project_id: projectId,
      tasks_completed: ['Wrote integration test script', 'Validated API routes'],
      tasks_planned: ['Build production zip files', 'Deliver presentation slides'],
      blockers: [],
      hours_worked: 40,
      notes: 'Test runner notes',
      isDraft: false
    };

    const submitRes = await fetch(`${BASE_URL}/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${aliceToken}`
      },
      body: JSON.stringify(reportBody)
    });

    if (submitRes.status !== 201) {
      const errData = await submitRes.json();
      throw new Error(`Report submission failed: ${errData.error}`);
    }
    const report = await submitRes.json();
    reportId = report.id;
    console.log(`✅ Alice successfully submitted report (ID: ${reportId}, Status: ${report.status})`);

    // 6. Reports History Lookup: Alice fetches her history
    const historyRes = await fetch(`${BASE_URL}/reports/my`, {
      headers: { 'Authorization': `Bearer ${aliceToken}` }
    });
    const history = await historyRes.json();
    if (history.length > 0) {
      console.log(`✅ Alice history returned ${history.length} records successfully.`);
    } else {
      throw new Error('History lookup returned empty');
    }

    // 7. Manager Reports Dashboard Filters
    console.log('\n4. Testing Manager Dashboard Reports Filters & Compliance...');
    const managerFilterRes = await fetch(`${BASE_URL}/reports/all?userId=2&projectId=${projectId}`, {
      headers: { 'Authorization': `Bearer ${managerToken}` }
    });
    const filteredReports = await managerFilterRes.json();
    if (filteredReports.length > 0 && filteredReports[0].user_id === 2) {
      console.log(`✅ Manager successfully filtered reports by Member Alice & Project. Returned ${filteredReports.length} records.`);
    } else {
      throw new Error('Manager filtering returned incorrect records or failed');
    }

    // 8. Manager Compliance Lookup
    const complianceRes = await fetch(`${BASE_URL}/reports/compliance?week_start_date=2026-07-06`, {
      headers: { 'Authorization': `Bearer ${managerToken}` }
    });
    const comp = await complianceRes.json();
    console.log(`✅ Manager compliance retrieved for week: 2026-07-06`);
    console.log(`   └ Compliance Rate: ${comp.compliance_rate}%`);
    console.log(`   └ Submitted Count: ${comp.submitted_count} | Pending Count: ${comp.pending_count}`);

    // 9. AI Assistant Chat
    console.log('\n5. Testing AI Chat Assistant Engine...');
    const chatRes = await fetch(`${BASE_URL}/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${managerToken}`
      },
      body: JSON.stringify({ message: 'What did alice work on?' })
    });
    const chatData = await chatRes.json();
    if (chatRes.status === 200) {
      console.log(`✅ AI Assistant Replied (${chatData.source}):`);
      console.log(`   "${chatData.reply.trim().substring(0, 150)}..."`);
    } else {
      throw new Error('AI Assistant Chat endpoint failed');
    }

    console.log('\n🚀 ALL TESTS COMPLETED SUCCESSFULLY! BACKEND STACK IS INTEGRATED AND READY.');
  } catch (err) {
    console.error('\n❌ Test execution failed with error:', err.message);
  }
}

runTests();
