import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

export default function OperatorPage() {
  const { status, tokens, user, toast } = useApp();
  const [farmers, setFarmers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [smsLog, setSmsLog] = useState([]);
  const [form, setForm] = useState({ farmer_id: '', litres: '', fat: '', snf: '', wait_saved_min: '10' });
  const [loading, setLoading] = useState(false);
  const [peopleCount, setPeopleCount] = useState(status.people_at_center || 0);

  useEffect(() => { setPeopleCount(status.people_at_center || 0); }, [status.people_at_center]);

  useEffect(() => {
    fetch('/api/farmers').then(r => r.json()).then(setFarmers).catch(() => {});
    fetch('/api/sessions/today').then(r => r.json()).then(setSessions).catch(() => {});
    fetch('/api/sms-log').then(r => r.json()).then(setSmsLog).catch(() => {});
  }, []);

  const isFree = !status.is_busy;

  const handleToggle = async (busy) => {
    await fetch('/api/status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_busy: busy, operator: user.name, people_at_center: status.people_at_center })
    });
  };

  const updateCount = async (newCount) => {
    const c = Math.max(0, newCount);
    setPeopleCount(c);
    await fetch('/api/status/count', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count: c, operator: user.name })
    });
  };

  const markArrived = async (farmer_id, farmer_name) => {
    await fetch(`/api/tokens/${farmer_id}/arrived`, { method: 'POST' });
    toast(`✅ Marked ${farmer_name} as arrived`, 'success');
  };

  const handleLog = async (e) => {
    e.preventDefault();
    if (!form.farmer_id || !form.litres) return;
    setLoading(true);
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmer_id: form.farmer_id,
          litres: parseFloat(form.litres),
          fat: parseFloat(form.fat) || 4.0,
          snf: parseFloat(form.snf) || 8.5,
          wait_saved_min: parseInt(form.wait_saved_min) || 10,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSessions(p => [data.session, ...p]);
        setForm({ farmer_id: '', litres: '', fat: '', snf: '', wait_saved_min: '10' });
        toast(`✅ Logged ${data.session.farmer_name} — ₹${data.session.amount}`, 'success');
        // Refresh sms log
        fetch('/api/sms-log').then(r => r.json()).then(setSmsLog).catch(() => {});
      }
    } finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-title">Operator Panel</div>
      <p className="page-sub">Welcome, {user.name} · Card: {user.card_id}</p>

      {/* Status toggles */}
      <div className="op-grid" style={{ marginBottom: '1rem' }}>
        <button className="btn btn-red btn-lg" onClick={() => handleToggle(true)} disabled={status.is_busy === 1}>
          🔴 Mark as BUSY
        </button>
        <button className="btn btn-green btn-lg" onClick={() => handleToggle(false)} disabled={status.is_busy === 0}>
          🟢 Mark as FREE
        </button>
      </div>

      {/* People at center count updater */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-title">People physically at center right now</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="count-control">
            <button className="count-btn" onClick={() => updateCount(peopleCount - 1)}>−</button>
            <div className="count-num">{peopleCount}</div>
            <button className="count-btn" onClick={() => updateCount(peopleCount + 1)}>+</button>
          </div>
          <div style={{ fontSize: 13, color: '#6b7280' }}>
            Tap + when a farmer enters the center.<br />Tap − when they leave. Farmers see this live on their phone.
          </div>
        </div>
      </div>

      {/* Who is coming list + mark arrived */}
      {tokens.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="section-header">
            <div className="section-title">🚗 Farmers on their way ({tokens.length})</div>
            <div className="section-sub">Mark as arrived when they reach center</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tokens.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{t.farmer_name}</span>
                  <span className="badge badge-gray" style={{ marginLeft: 8 }}>{t.village}</span>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                    Declared at {new Date(t.declared_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <button className="btn btn-green" style={{ padding: '6px 14px', fontSize: 12 }}
                  onClick={() => markArrived(t.farmer_id, t.farmer_name)}>
                  ✅ Mark arrived
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid2">
        {/* Log session */}
        <div className="card">
          <div className="card-title">Log farmer visit</div>
          <form onSubmit={handleLog}>
            <div className="form-group">
              <label className="form-label">Farmer</label>
              <select className="form-select" value={form.farmer_id} onChange={e => setForm(p => ({ ...p, farmer_id: e.target.value }))} required>
                <option value="">Select farmer...</option>
                {farmers.map(f => <option key={f.id} value={f.id}>{f.name} ({f.unique_id}) — {f.village}</option>)}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div className="form-group">
                <label className="form-label">Litres</label>
                <input className="form-input" type="number" step="0.1" min="0" placeholder="18.5" value={form.litres} onChange={e => setForm(p => ({ ...p, litres: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Wait saved (min)</label>
                <input className="form-input" type="number" min="0" value={form.wait_saved_min} onChange={e => setForm(p => ({ ...p, wait_saved_min: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Fat %</label>
                <input className="form-input" type="number" step="0.01" placeholder="4.0" value={form.fat} onChange={e => setForm(p => ({ ...p, fat: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">SNF %</label>
                <input className="form-input" type="number" step="0.01" placeholder="8.5" value={form.snf} onChange={e => setForm(p => ({ ...p, snf: e.target.value }))} />
              </div>
            </div>
            <button className="btn btn-blue" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? 'Saving...' : '✅ Log Visit & Calculate Payment'}
            </button>
          </form>
        </div>

        {/* Today sessions + SMS log */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
          <div className="card" style={{ flex: 1 }}>
            <div className="card-title">Today's sessions ({sessions.length})</div>
            <div style={{ maxHeight: 200, overflowY: 'auto' }}>
              {sessions.length === 0 ? <div className="empty">No sessions yet</div> :
                sessions.map(s => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #f3f4f6', fontSize: 13 }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{s.farmer_name}</div>
                      <div style={{ color: '#9ca3af', fontSize: 12 }}>{new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 600 }}>{s.litres}L</div>
                      <div style={{ color: '#16a34a', fontSize: 12 }}>₹{s.amount}</div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>

          <div className="card">
            <div className="card-title">📱 SMS alerts sent ({smsLog.length})</div>
            <div style={{ maxHeight: 160, overflowY: 'auto' }}>
              {smsLog.length === 0 ? <div style={{ fontSize: 13, color: '#9ca3af', padding: '8px 0' }}>No alerts triggered yet. Alerts fire after 25 min no-show.</div> :
                smsLog.map(s => (
                  <div key={s.id} className="sms-item">
                    <div className="sms-phone">📱 {s.phone} · {s.farmer_name} ({s.unique_id})</div>
                    <div className="sms-msg">{s.message}</div>
                    <div className="sms-time">{new Date(s.sent_at).toLocaleTimeString()}</div>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
