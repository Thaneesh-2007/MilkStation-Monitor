import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { login, user } = useApp();
  const navigate = useNavigate();
  const [role, setRole] = useState('farmer');
  const [form, setForm] = useState({ unique_id: '', card_id: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    if (user.role === 'farmer') navigate('/');
    if (user.role === 'operator') navigate('/operator');
    if (user.role === 'admin') navigate('/admin');
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      let creds = {};
      if (role === 'farmer') creds = { unique_id: form.unique_id };
      if (role === 'operator') creds = { card_id: form.card_id };
      if (role === 'admin') creds = { email: form.email, password: form.password };
      const u = await login(role, creds);
      if (u.role === 'farmer') navigate('/');
      if (u.role === 'operator') navigate('/operator');
      if (u.role === 'admin') navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo">🥛</div>
        <div className="login-title">MilkMonitor</div>
        <div className="login-sub">Dairy Collection Center — Live Status</div>

        <div className="role-tabs">
          <button className={`role-tab ${role === 'farmer' ? 'active-farmer' : ''}`} onClick={() => { setRole('farmer'); setError(''); }}>
            🌾 Farmer
          </button>
          <button className={`role-tab ${role === 'operator' ? 'active-operator' : ''}`} onClick={() => { setRole('operator'); setError(''); }}>
            🧑‍💼 Operator
          </button>
          <button className={`role-tab ${role === 'admin' ? 'active-admin' : ''}`} onClick={() => { setRole('admin'); setError(''); }}>
            📊 Admin
          </button>
        </div>

        {error && <div className="error-msg">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          {role === 'farmer' && (
            <div className="form-group">
              <label className="form-label">Your Farmer ID (given by center)</label>
              <input className="form-input" placeholder="e.g. FARM001" value={form.unique_id}
                onChange={e => setForm(p => ({ ...p, unique_id: e.target.value }))} required />
            </div>
          )}
          {role === 'operator' && (
            <div className="form-group">
              <label className="form-label">Operator ID Card Number</label>
              <input className="form-input" placeholder="e.g. OP001" value={form.card_id}
                onChange={e => setForm(p => ({ ...p, card_id: e.target.value }))} required />
            </div>
          )}
          {role === 'admin' && (<>
            <div className="form-group">
              <label className="form-label">Admin Email</label>
              <input className="form-input" type="email" placeholder="admin@milkcenter.com" value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="••••••••" value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
            </div>
          </>)}

          <button className="btn btn-blue btn-lg" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In →'}
          </button>
        </form>

        <div className="hint-box">
          <strong>Demo credentials:</strong><br />
          🌾 Farmer: FARM001 to FARM010<br />
          🧑‍💼 Operator: OP001 or OP002<br />
          📊 Admin: admin@milkcenter.com / admin123
        </div>
      </div>
    </div>
  );
}
