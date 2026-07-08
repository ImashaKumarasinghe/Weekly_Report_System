const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const db = require('./db');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/ai', require('./routes/ai'));

// Basic health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', database: db.db ? 'Connected' : 'Disconnected' });
});

// Initialize database and start server
async function startServer() {
  try {
    await db.initDb();
    app.listen(PORT, () => {
      console.log(`Backend Server is running on port ${PORT}`);
      console.log(`Open Database path: ${path.resolve(__dirname, '../weekly_reports.db')}`);
    });
  } catch (err) {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  }
}

startServer();
