import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';

export default function FarmerPage() {
  const { status, tokens, todayCount, user, toast } = useApp();
  const [summary, setSummary] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [myToken, setMyToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(null);

  const isFree = !status.is_busy;
  const isMe = (t) => t.farmer_id === user.id;

  const loadData = useCallback(() => {
    fetch('/api/analytics/summary').then(r => r.json()).then(setSummary).catch(() => {});
    fetch('/api/sessions/today').then(r => r.json()).then(setSessions).catch(() => {});
  }, []);

  useEffect(() => { loadData(); const t = setInterval(loadData, 20000); return () => clearInterval(t); }, [loadData]);

  // Check if I have an active token
  useEffect(() => {
    const mine = tokens.find(t => t.farmer_id === user.id);
    setMyToken(mine || null);
  }, [tokens, user.id]);

  // Countdown timer for my token
  useEffect(() => {
    if (!myToken) { setTimer(null); return; }
    const update = () => {
      const elapsed = Date.now() - new Date(myToken.declared_at).getTime();
      const remaining = Math.max(0, 25 * 60 * 1000 - elapsed);
      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      setTimer(`${mins}m ${String(secs).padStart(2, '0')}s`);
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [myToken]);

  const declareComingn = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tokens', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmer_id: user.id })
      });
      const data = await res.json();
      if (data.success) toast(`✅ Token set! Others can see you're coming.`, 'success');
    } catch { toast('Failed to set token', 'error'); }
    finally { setLoading(false); }
  };

  const cancelToken = async () => {
    setLoading(true);
    try {
      await fetch(`/api/tokens/${user.id}`, { method: 'DELETE' });
      toast('Token cancelled', 'info');
    } catch { toast('Failed to cancel', 'error'); }
    finally { setLoading(false); }
  };

  function timeAgo(dateStr) {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  }

  return (
    <div>
      <div className="page-title">Good morning, {user.name}!</div>
      <p className="page-sub">ID: {user.unique_id} · {user.village}</p>

      {/* Main status hero */}
      <div className="status-hero">
        <div className={`status-indicator ${isFree ? 'status-free' : 'status-busy'}`}>
          {isFree ? '🟢' : '🔴'}
        </div>
        <div className={`status-title ${isFree ? 'status-free-text' : 'status-busy-text'}`}>
          {isFree ? 'Center is Free!' : 'Center is Busy'}
        </div>
        <div className="status-sub">
          {isFree ? 'You can come now — no queue expected.' : 'Testing is in progress. Check back soon.'}
        </div>
        <div style={{ marginTop: 10 }}>
          <span className="status-badge">👤 {status.operator}</span>
          <span className="status-badge">🕐 {timeAgo(status.changed_at)}</span>
        </div>

        {/* Live counts */}
        <div className="count-row">
          <div className="count-badge count-badge-blue">
            🏠 <strong>{status.people_at_center}</strong> people at center now
          </div>
          <div className="count-badge count-badge-amber">
            🚗 <strong>{tokens.length}</strong> on their way
          </div>
          <div className="count-badge count-badge-green">
            ✅ <strong>{todayCount}</strong> served today
          </div>
        </div>
      </div>

      {/* I am coming token */}
      <div className={`token-card ${myToken ? 'token-mine' : ''}`}>
        <div className="section-header">
          <div className="section-title">
            {myToken ? '🚗 You said you are coming' : '📢 Let everyone know you are coming'}
          </div>
          {myToken && timer && (
            <div style={{ fontSize: 13, color: '#1e3a8a', fontWeight: 600 }}>
              ⏱ Alert in {timer} if you don't arrive
            </div>
          )}
        </div>

        {!myToken ? (
          <div>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>
              Tap the button before leaving home. Other farmers will see your name. If you don't arrive in 25 minutes, we'll send an SMS reminder to your phone ({user.phone}).
            </p>
            <button className="btn btn-blue" onClick={declareComingn} disabled={loading}>
              {loading ? 'Setting...' : '🚗 I am coming to the center'}
            </button>
          </div>
        ) : (
          <div>
            <p style={{ fontSize: 13, color: '#1e3a8a', marginBottom: 12 }}>
              Your token is active. You declared at {new Date(myToken.declared_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Come within 25 minutes or an SMS will be sent to <strong>{user.phone}</strong>.
            </p>
            <button className="btn btn-outline-red" onClick={cancelToken} disabled={loading}>
              {loading ? '...' : '❌ Cancel — I am not coming'}
            </button>
          </div>
        )}
      </div>

      {/* Who is coming list */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="section-header">
          <div className="section-title">🚗 Who is on their way ({tokens.length})</div>
          <div className="section-sub">Live — updates instantly</div>
        </div>
        {tokens.length === 0 ? (
          <div className="empty"><div className="empty-icon">🤷</div>Nobody has declared they're coming yet.</div>
        ) : (
          <div className="token-list">
            {tokens.map(t => (
              <div key={t.id} className={`token-item ${isMe(t) ? 'token-item-me' : ''}`}>
                <div className="token-dot" />
                <span>{t.farmer_name}</span>
                {t.village && <span style={{ fontSize: 11, color: '#9ca3af' }}>· {t.village}</span>}
                {isMe(t) && <span style={{ fontSize: 11, fontWeight: 700 }}>· You</span>}
                <span style={{ fontSize: 11, color: '#9ca3af' }}>{timeAgo(t.declared_at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Today's sessions */}
      <div className="card">
        <div className="section-header">
          <div className="section-title">Today's completed visits</div>
          <div className="section-sub">{sessions.length} farmers done</div>
        </div>
        {sessions.length === 0 ? (
          <div className="empty"><div className="empty-icon">📭</div>No visits yet today.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Farmer</th><th>Village</th><th>Time</th><th>Qty (L)</th><th>Amount</th><th>Wait saved</th>
              </tr></thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id} style={{ background: s.farmer_id === user.id ? '#eff6ff' : '' }}>
                    <td><strong>{s.farmer_name}</strong> {s.farmer_id === user.id && <span className="badge badge-blue">You</span>}</td>
                    <td><span className="badge badge-gray">{s.village || '—'}</span></td>
                    <td style={{ color: '#6b7280' }}>{new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{s.litres}</td>
                    <td style={{ fontWeight: 600, color: '#16a34a' }}>₹{s.amount}</td>
                    <td><span className="badge badge-green">-{s.wait_saved_min}m</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
