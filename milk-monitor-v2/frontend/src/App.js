import React from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import FarmerPage from './pages/FarmerPage';
import OperatorPage from './pages/OperatorPage';
import AdminPage from './pages/AdminPage';
import FarmersPage from './pages/FarmersPage';
import './App.css';

function ProtectedRoute({ children, roles }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Nav() {
  const { user, logout, connected, status } = useApp();
  if (!user) return null;
  return (
    <nav className="nav">
      <div className="nav-brand">
        <span className="nav-icon">🥛</span>
        <span className="nav-title">MilkMonitor</span>
        <span className={`ws-dot ${connected ? 'ws-on' : 'ws-off'}`} title={connected ? 'Live' : 'Reconnecting'} />
        <span className={`center-pill ${status.is_busy ? 'pill-busy' : 'pill-free'}`}>
          {status.is_busy ? '🔴 Busy' : '🟢 Free'}
        </span>
      </div>
      <div className="nav-links">
        {user.role === 'farmer' && <NavLink to="/">Home</NavLink>}
        {user.role === 'operator' && <NavLink to="/operator">Panel</NavLink>}
        {user.role === 'admin' && <>
          <NavLink to="/admin">Dashboard</NavLink>
          <NavLink to="/farmers">Farmers</NavLink>
        </>}
        <div className="nav-user">
          <span className="nav-name">{user.name}</span>
          <span className={`role-badge role-${user.role}`}>{user.role}</span>
          <button className="btn-logout" onClick={logout}>Logout</button>
        </div>
      </div>
    </nav>
  );
}

function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts">
      {toasts.map(n => <div key={n.id} className={`toast toast-${n.type}`}>{n.msg}</div>)}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Nav />
        <Toasts />
        <main className="main">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<ProtectedRoute roles={['farmer']}><FarmerPage /></ProtectedRoute>} />
            <Route path="/operator" element={<ProtectedRoute roles={['operator']}><OperatorPage /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPage /></ProtectedRoute>} />
            <Route path="/farmers" element={<ProtectedRoute roles={['admin']}><FarmersPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AppProvider>
  );
}
