import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, Database, Cpu, Sparkles, AlertCircle, Wrench } from 'lucide-react';

export default function Presentation() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    // Slide 0: Title
    {
      title: "Weekly Report Generator & Team Dashboard",
      subtitle: "Technical Assignment Presentation",
      icon: <Cpu size={48} style={{ color: 'var(--primary)' }} />,
      content: (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '1.2rem', marginBottom: '2rem', color: 'var(--text-secondary)' }}>
            A Full-Stack Web Application for Team Syncing, Manager Analysis, and AI Assistant Operations.
          </p>
          <div style={{ display: 'inline-block', padding: '1rem 2rem', background: 'var(--primary-light)', borderRadius: '12px', fontSize: '0.9rem' }}>
            <strong>Prepared by:</strong> Antigravity Coding Assistant<br />
            <strong>Tech Stack:</strong> React + Node.js + Express + SQLite + Gemini AI
          </div>
        </div>
      )
    },
    // Slide 1: Architecture
    {
      title: "System Architecture Overview",
      subtitle: "Modular decoupling for high performance and portability",
      icon: <Cpu size={48} style={{ color: 'var(--primary)' }} />,
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', fontSize: '0.9rem' }}>
          <div>
            <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontWeight: '700' }}>Frontend Client (Vite + React)</h4>
            <ul>
              <li><strong>CSS Architecture:</strong> Pure Vanilla CSS styling system using responsive grids, custom scrollbars, and HSL style tokens.</li>
              <li><strong>Interactive Dashboards:</strong> Beautiful charting using Recharts to present workload and compliance metrics.</li>
              <li><strong>State Control:</strong> Full React context driving visual dark/light themes and persistent sessions.</li>
            </ul>
          </div>
          <div>
            <h4 style={{ color: 'var(--accent)', marginBottom: '0.5rem', fontWeight: '700' }}>Backend Services & Storage</h4>
            <ul>
              <li><strong>REST APIs:</strong> High-performance router design built on top of Node.js and Express server.</li>
              <li><strong>Database Schema:</strong> SQLite database instance containing foreign keys and index configurations.</li>
              <li><strong>Authentication:</strong> Encrypted tokens (JWT) paired with secure password hashing via bcryptjs.</li>
            </ul>
          </div>
        </div>
      )
    },
    // Slide 2: ER Diagram
    {
      title: "Database Design & ER Diagram",
      subtitle: "Relational mapping for tracking tasks and status compliance",
      icon: <Database size={48} style={{ color: 'var(--primary)' }} />,
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2rem', alignItems: 'center', fontSize: '0.85rem' }}>
          {/* ER Diagram Representation */}
          <div style={{ 
            backgroundColor: 'var(--bg-primary)', 
            padding: '1.5rem', 
            borderRadius: '8px', 
            border: '1px solid var(--border-color)', 
            fontFamily: 'monospace',
            lineHeight: '1.4'
          }}>
            <div style={{ color: 'var(--primary)', fontWeight: '700', marginBottom: '0.5rem' }}>[USERS]</div>
            <div style={{ paddingLeft: '1rem', marginBottom: '0.5rem' }}>
              id (PK) | username (UNIQUE) | password_hash | role (manager / team_member)
            </div>

            <div style={{ color: 'var(--success)', fontWeight: '700', marginBottom: '0.5rem' }}>[PROJECTS]</div>
            <div style={{ paddingLeft: '1rem', marginBottom: '0.5rem' }}>
              id (PK) | name (UNIQUE) | description | created_at
            </div>

            <div style={{ color: 'var(--accent)', fontWeight: '700', marginBottom: '0.5rem' }}>[REPORTS]</div>
            <div style={{ paddingLeft: '1rem', marginBottom: '0.5rem' }}>
              id (PK) | user_id (FK) | project_id (FK) | week_start_date (YYYY-MM-DD) | tasks_completed (JSON) | tasks_planned (JSON) | blockers (JSON) | hours_worked | status (submitted/pending/late) | submitted_at
            </div>

            <div style={{ color: 'var(--text-secondary)', fontWeight: '700', marginBottom: '0.5rem' }}>[USER_PROJECTS] (Join Table)</div>
            <div style={{ paddingLeft: '1rem' }}>
              user_id (PK, FK) | project_id (PK, FK)
            </div>
          </div>

          <div>
            <h4 style={{ marginBottom: '0.5rem', fontWeight: '700' }}>Relationship Logic</h4>
            <ul>
              <li><strong>One-to-Many:</strong> A User can submit multiple weekly reports.</li>
              <li><strong>Categorization:</strong> Reports are mapped to specific projects to categorize activities.</li>
              <li><strong>Many-to-Many:</strong> Users can be associated with multiple active projects via user_projects.</li>
              <li><strong>Consistency:</strong> The reports structure uses identical JSON arrays for tasks, keeping reporting formats completely uniform.</li>
            </ul>
          </div>
        </div>
      )
    },
    // Slide 3: API & Auth
    {
      title: "API Design & Role-Based Access Control",
      subtitle: "Securing endpoints and managing team access scopes",
      icon: <ShieldCheck size={48} style={{ color: 'var(--primary)' }} />,
      content: (
        <div style={{ fontSize: '0.85rem' }}>
          <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
            Each request checks the <code>Authorization: Bearer &lt;Token&gt;</code> header. The decrypted payload asserts permissions:
          </p>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                <th style={{ padding: '8px' }}>Endpoint Route</th>
                <th style={{ padding: '8px' }}>HTTP Method</th>
                <th style={{ padding: '8px' }}>Access Required</th>
                <th style={{ padding: '8px' }}>Operation Description</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '8px' }}><code>/api/auth/register, /login</code></td>
                <td style={{ padding: '8px' }}>POST</td>
                <td style={{ padding: '8px' }}>Anonymous</td>
                <td style={{ padding: '8px' }}>Signup & login (creates session)</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '8px' }}><code>/api/reports/my</code></td>
                <td style={{ padding: '8px' }}>GET, POST, PUT</td>
                <td style={{ padding: '8px' }}>Team Member</td>
                <td style={{ padding: '8px' }}>Write/edit/view own reports</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '8px' }}><code>/api/reports/all</code></td>
                <td style={{ padding: '8px' }}>GET</td>
                <td style={{ padding: '8px' }}>Manager</td>
                <td style={{ padding: '8px' }}>Filter team reports list</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '8px' }}><code>/api/projects</code></td>
                <td style={{ padding: '8px' }}>POST, PUT, DELETE</td>
                <td style={{ padding: '8px' }}>Manager</td>
                <td style={{ padding: '8px' }}>CRUD management for categories</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '8px' }}><code>/api/ai/chat</code></td>
                <td style={{ padding: '8px' }}>POST</td>
                <td style={{ padding: '8px' }}>Manager</td>
                <td style={{ padding: '8px' }}>Query AI on team database</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    },
    // Slide 4: AI Assistant
    {
      title: "AI Chat Assistant Engine",
      subtitle: "A lightweight RAG implementation with automated local backup",
      icon: <Sparkles size={48} style={{ color: 'var(--primary)' }} />,
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '2rem', fontSize: '0.85rem' }}>
          <div>
            <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontWeight: '700' }}>Primary Path: Gemini API RAG</h4>
            <p style={{ marginBottom: '0.75rem' }}>
              When a query is entered:
            </p>
            <ol style={{ paddingLeft: '1.2rem', marginBottom: '1rem' }}>
              <li>Backend gathers recent active weekly reports from the DB.</li>
              <li>Compiles a structured markdown context payload containing tasks, hours, and blockers.</li>
              <li>Dispatches requests directly to Gemini 1.5 Flash using REST calls.</li>
              <li>Generates highly analytical team answers.</li>
            </ol>
          </div>
          <div>
            <h4 style={{ color: 'var(--accent)', marginBottom: '0.5rem', fontWeight: '700' }}>Fallback Path: NLP Query Parser</h4>
            <p>
              In the absence of a <code>GEMINI_API_KEY</code>, the local fallback engine matches keywords:
            </p>
            <ul>
              <li><strong>Blocker Queries:</strong> Scrapes DB files, pulls items where blockers exist, and lists them.</li>
              <li><strong>User Queries:</strong> Isolates the member's name and prints their direct activity feed.</li>
              <li><strong>Summarize Queries:</strong> Tabulates overall hours, project scope, and recent task lists.</li>
            </ul>
          </div>
        </div>
      )
    },
    // Slide 5: Challenges & Improvements
    {
      title: "Key Challenges & Solutions",
      subtitle: "Overcoming development blockers during implementation",
      icon: <AlertCircle size={48} style={{ color: 'var(--primary)' }} />,
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', fontSize: '0.9rem' }}>
          <div>
            <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontWeight: '700' }}>Challenge: Submission Deadlines</h4>
            <p style={{ color: 'var(--text-secondary)' }}>
              Calculating <em>late</em> vs. <em>submitted</em> states dynamically without complex scheduler configurations.
            </p>
            <p style={{ marginTop: '0.5rem' }}>
              <strong>Solution:</strong> Written timestamp calculation. Compares report date range start with Friday 18:00 cutoff: if submission time is greater than cutoff, mark late.
            </p>
          </div>
          <div>
            <h4 style={{ color: 'var(--accent)', marginBottom: '0.5rem', fontWeight: '700' }}>Challenge: Zero-Config AI Support</h4>
            <p style={{ color: 'var(--text-secondary)' }}>
              Managers need a working AI chatbot experience even when API keys are not locally configured.
            </p>
            <p style={{ marginTop: '0.5rem' }}>
              <strong>Solution:</strong> A keyword-based matching engine mimicking full natural language responses by executing SQLite database lookups.
            </p>
          </div>
        </div>
      )
    },
    // Slide 6: Future Scope
    {
      title: "Future Improvements",
      subtitle: "Scaling the architecture for enterprise deployment",
      icon: <Wrench size={48} style={{ color: 'var(--primary)' }} />,
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', fontSize: '0.9rem' }}>
          <div>
            <h4 style={{ marginBottom: '0.5rem', fontWeight: '700' }}>Security & Auth</h4>
            <ul>
              <li>Integration with Enterprise Single Sign-On (OAuth2 / Google Workspace / Microsoft Active Directory).</li>
              <li>Support for granular workspace permissions (e.g. project-specific leads, division managers).</li>
            </ul>
          </div>
          <div>
            <h4 style={{ marginBottom: '0.5rem', fontWeight: '700' }}>Advanced AI & Syncing</h4>
            <ul>
              <li>Support for automated Slack / MS Teams notifications when reports are due.</li>
              <li>Advanced vector databases (ChromaDB / Pinecone) for deep contextual RAG over historical records.</li>
            </ul>
          </div>
        </div>
      )
    }
  ];

  const handleNext = () => {
    setCurrentSlide(prev => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const handlePrev = () => {
    setCurrentSlide(prev => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Technical Presentation & ERD</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Review the application design, ER schema, and system workflows.
        </p>
      </div>

      <div className="card slideshow-container">
        {/* Progress Bar */}
        <div style={{ 
          height: '4px', 
          backgroundColor: 'var(--border-color)', 
          width: '100%', 
          position: 'absolute', 
          top: 0, 
          left: 0 
        }}>
          <div style={{ 
            height: '100%', 
            backgroundColor: 'var(--primary)', 
            width: `${((currentSlide + 1) / slides.length) * 100}%`,
            transition: 'width var(--transition-fast)'
          }}></div>
        </div>

        {/* Slide Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
          {slides[currentSlide].icon}
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>{slides[currentSlide].title}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{slides[currentSlide].subtitle}</p>
          </div>
          <span style={{ marginLeft: 'auto', fontSize: '0.85rem', fontWeight: '700', backgroundColor: 'var(--border-color)', padding: '0.2rem 0.6rem', borderRadius: '4px' }}>
            Slide {currentSlide + 1} of {slides.length}
          </span>
        </div>

        {/* Slide Body */}
        <div className="slide-content">
          {slides[currentSlide].content}
        </div>

        {/* Slide Controls */}
        <div className="slide-nav">
          <button className="btn btn-secondary btn-sm" onClick={handlePrev} style={{ gap: '4px' }}>
            <ArrowLeft size={16} /> Prev
          </button>
          
          <div style={{ display: 'flex', gap: '6px' }}>
            {slides.map((_, i) => (
              <button 
                key={i} 
                onClick={() => setCurrentSlide(i)}
                style={{ 
                  width: '10px', 
                  height: '10px', 
                  borderRadius: '50%', 
                  border: 'none', 
                  backgroundColor: i === currentSlide ? 'var(--primary)' : 'var(--border-color)', 
                  cursor: 'pointer',
                  padding: 0
                }}
              />
            ))}
          </div>

          <button className="btn btn-primary btn-sm" onClick={handleNext} style={{ gap: '4px' }}>
            Next <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
