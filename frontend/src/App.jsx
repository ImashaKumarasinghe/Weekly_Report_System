import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ChatWidget from './components/ChatWidget';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import Projects from './pages/Projects';
import Presentation from './pages/Presentation';
import { ThemeProvider } from './components/ThemeContext';

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${savedToken}`
        }
      })
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Session invalid');
      })
      .then(userData => {
        setUser(userData);
        setToken(savedToken);
      })
      .catch(() => {
        localStorage.removeItem('token');
      })
      .finally(() => {
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  const handleLoginSuccess = (newToken, userData) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
        <div style={{ fontSize: '1.2rem', fontFamily: 'var(--font-heading)', color: 'var(--primary)', fontWeight: 'bold' }}>
          Initializing WeeklySync...
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <Router>
        <div className="app-container">
          <Navbar user={user} onLogout={handleLogout} />
          
          <main className="main-content">
            <Routes>
              {/* Public Routes */}
              <Route 
                path="/login" 
                element={!user ? <Login onLoginSuccess={handleLoginSuccess} /> : <Navigate to={user.role === 'manager' ? '/' : '/reports'} />} 
              />
              <Route 
                path="/register" 
                element={!user ? <Register onRegisterSuccess={handleLoginSuccess} /> : <Navigate to={user.role === 'manager' ? '/' : '/reports'} />} 
              />

              {/* Protected Routes */}
              <Route 
                path="/" 
                element={
                  user ? (
                    user.role === 'manager' ? <Dashboard /> : <Navigate to="/reports" />
                  ) : (
                    <Navigate to="/login" />
                  )
                } 
              />
              <Route 
                path="/reports" 
                element={user ? <Reports /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/projects" 
                element={
                  user ? (
                    user.role === 'manager' ? <Projects /> : <Navigate to="/reports" />
                  ) : (
                    <Navigate to="/login" />
                  )
                } 
              />
              <Route 
                path="/presentation" 
                element={user ? <Presentation /> : <Navigate to="/login" />} 
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to={user ? (user.role === 'manager' ? '/' : '/reports') : '/login'} />} />
            </Routes>
          </main>

          {/* AI Assistant Chat Widget (Only visible to authenticated managers) */}
          {user && user.role === 'manager' && <ChatWidget />}
        </div>
      </Router>
    </ThemeProvider>
  );
}
