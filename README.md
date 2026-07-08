# Weekly Report Generator & Team Dashboard (WeeklySync)

WeeklySync is a full-stack web application that enables individual team members to submit structured weekly work reports, and allows managers/admins to filter, analyze, and gain metrics insights across the team through a consolidated visual dashboard. The system features role-based access control, interactive charts, and an AI Chat Assistant.

---

## Deliverables & Links

- **ER Diagram**: Mermaid schema definition included below and interactive SVG available in-app on the **Presentation & ERD** page.
- **Technical Presentation**: Beautiful slide carousel viewer embedded inside the app's **Presentation & ERD** page.
- **Repository Code**: Fully organized into `frontend/` and `backend/` directories.

---

## System Architecture

```
[ Vite + React Client ] (Port: 3000)
       │
       ▼ (HTTP Requests with JWT Bearer Token)
[ Express API Server ] (Port: 5000)
       ├───────────────┐
       ▼               ▼
[ SQLite Database ] [ Gemini API / Local Fallback NLP ]
```

1. **Frontend (Vite / React)**: SPA styled with custom Vanilla CSS for premium aesthetics. Visualizations are powered by Recharts. Supports global dark/light theme switching.
2. **Backend (Node.js / Express)**: REST API utilizing JSON Web Tokens (JWT) and bcryptjs for secure session handling and role-based endpoints.
3. **Database (SQLite)**: Standard SQLite file database for single-file portability and simple setup. Initializes and seeds automatically on first run.
4. **AI Assistant (Gemini Flash / Local NLP)**: Combines Gemini API generative summaries (if `GEMINI_API_KEY` is present) with a local keyword NLP database query fallback (if no key is configured) to ensure a complete chatbot experience out of the box.

---

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS {
        integer id PK
        string username UNIQUE
        string password_hash
        string role "manager | team_member"
        datetime created_at
    }
    PROJECTS {
        integer id PK
        string name UNIQUE
        string description
        datetime created_at
    }
    REPORTS {
        integer id PK
        integer user_id FK
        integer project_id FK
        string week_start_date "YYYY-MM-DD"
        string tasks_completed "JSON array"
        string tasks_planned "JSON array"
        string blockers "JSON array"
        real hours_worked
        string notes
        string status "submitted | pending | late"
        datetime submitted_at
        datetime created_at
    }
    USER_PROJECTS {
        integer user_id PK, FK
        integer project_id PK, FK
    }

    USERS ||--o{ REPORTS : submits
    PROJECTS ||--o{ REPORTS : references
    USERS ||--o{ USER_PROJECTS : assigned
    PROJECTS ||--o{ USER_PROJECTS : assigned
```

---

## Setup & Running Instructions

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (v9 or higher recommended)

---

### Step 1: Install Dependencies

Open a terminal at the project root directory and run:

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

### Step 2: Configure Environment Settings (Optional)

Create a file named `.env` in the `backend/` folder:

```env
PORT=5000
JWT_SECRET=super_secret_key_change_me_in_prod
# Optional: Add your Google Gemini API key to enable conversational chatbot summaries
GEMINI_API_KEY=your_gemini_api_key_here
```

---

### Step 3: Run the Application

#### Run Backend Server
In the `backend/` folder, run:
```bash
npm start
```
*Note: The SQLite database file (`weekly_reports.db`) will be automatically created and seeded with default projects, team members, and reports for testing.*

#### Run Frontend Client
In a separate terminal tab in the `frontend/` folder, run:
```bash
npm run dev
```

The React client will run at: **`http://localhost:3000`**

---

## Seeding & Test Credentials

The database seeds automatically on startup with two user roles for instant validation:

1. **Manager View (Admin)**
   - **Username**: `manager`
   - **Password**: `manager123`
   - *Use this account to view dashboard metrics, filters, Recharts trends, assign team members, and chat with the AI widget.*

2. **Team Member View (Alice)**
   - **Username**: `alice`
   - **Password**: `alice123`
   - *Use this account to log reports, save drafts, edit completed tasks, and view submission history timelines.*

3. **Team Member View (Bob)**
   - **Username**: `bob`
   - **Password**: `bob123`
