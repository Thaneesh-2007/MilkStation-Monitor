import React, { useEffect, useState, useCallback } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2'];

export default function AdminPage() {
  const [summary, setSummary] = useState({});
  const [hourly, setHourly] = useState([]);
  const [weekly, setWeekly] = useState([]);
  const [village, setVillage] = useState([]);
  const [history, setHistory] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [smsLog, setSmsLog] = useState([]);

  const load = useCallback(() => {
    fetch('/api/analytics/summary').then(r => r.json()).then(setSummary).catch(() => {});
    fetch('/api/analytics/hourly').then(r => r.json()).then(data => {
      const filled = [];
      for (let h = 5; h <= 20; h++) {
        const found = data.find(d => parseInt(d.hour) === h);
        filled.push({ hour: `${h}:00`, count: found ? found.count : 0 });
      }
      setHourly(filled);
    }).catch(() => {});
    fetch('/api/analytics/weekly').then(r => r.json()).then(data =>
      setWeekly(data.map(d => ({ ...d, day: new Date(d.day + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }), total_litres: Math.round(d.total_litres || 0) })))
    ).catch(() => {});
    fetch('/api/analytics/village').then(r => r.json()).then(setVillage).catch(() => {});
    fetch('/api/status/history').then(r => r.json()).then(setHistory).catch(() => {});
    fetch('/api/sessions/today').then(r => r.json()).then(setSessions).catch(() => {});
    fetch('/api/sms-log').then(r => r.json()).then(setSmsLog).catch(() => {});
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  return (
    <div>
      <div className="page-title">Admin Dashboard</div>
      <p className="page-sub">Auto-refreshes every 15 seconds.</p>

      <div className="metrics">
        <div className="metric" style={{ borderTop: '3px solid #16a34a' }}>
          <div className="metric-label">Farmers Served</div>
          <div className="metric-value">{summary.farmers_served || 0}</div>
          <div className="metric-sub">today</div>
        </div>
        <div className="metric" style={{ borderTop: '3px solid #2563eb' }}>
          <div className="metric-label">Milk Collected</div>
          <div className="metric-value">{Math.round(summary.total_litres || 0)}L</div>
          <div className="metric-sub">today total</div>
        </div>
        <div className="metric" style={{ borderTop: '3px solid #d97706' }}>
          <div className="metric-label">On their way</div>
          <div className="metric-value">{summary.coming_count || 0}</div>
          <div className="metric-sub">active tokens</div>
        </div>
        <div className="metric" style={{ borderTop: '3px solid #7c3aed' }}>
          <div className="metric-label">SMS Alerts</div>
          <div className="metric-value">{smsLog.length}</div>
          <div className="metric-sub">no-show alerts sent</div>
        </div>
      </div>

      {/* Hourly chart */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="section-header">
          <div className="section-title">Hourly Footfall Today</div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={hourly} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#9ca3af' }} interval={1} />
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} allowDecimals={false} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} name="Farmers" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid2" style={{ marginBottom: '1rem' }}>
        <div className="card">
          <div className="section-title" style={{ marginBottom: '.75rem' }}>Weekly Milk Volume (L)</div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={weekly} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#9ca3af' }} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Line type="monotone" dataKey="total_litres" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 4 }} name="Litres" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="section-title" style={{ marginBottom: '.75rem' }}>By Village Today</div>
          {village.length === 0 ? <div className="empty">No data yet</div> : (
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={village} dataKey="count" nameKey="village" cx="50%" cy="50%" outerRadius={60}
                  label={({ village: v, percent }) => `${v} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {village.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid2" style={{ marginBottom: '1rem' }}>
        {/* Status history */}
        <div className="card">
          <div className="card-title">Status change log</div>
          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {history.map(h => (
              <div className="history-item" key={h.id}>
                <div className="h-dot" style={{ background: h.is_busy ? '#dc2626' : '#16a34a' }} />
                <div style={{ flex: 1 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{h.is_busy ? 'Busy' : 'Free'}</span>
                  <span style={{ color: '#9ca3af', fontSize: 12, marginLeft: 6 }}>by {h.operator}</span>
                  {h.people_at_center !== undefined && <span className="badge badge-blue" style={{ marginLeft: 8 }}>{h.people_at_center} people</span>}
                </div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>{new Date(h.changed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
            ))}
          </div>
        </div>
        {/* SMS log */}
        <div className="card">
          <div className="card-title">📱 No-show SMS alerts ({smsLog.length})</div>
          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {smsLog.length === 0 ? <div style={{ fontSize: 13, color: '#9ca3af', padding: '8px 0' }}>No alerts sent yet.</div> :
              smsLog.map(s => (
                <div key={s.id} className="sms-item">
                  <div className="sms-phone">{s.farmer_name} ({s.unique_id}) · {s.phone}</div>
                  <div className="sms-msg">{s.message}</div>
                  <div className="sms-time">{new Date(s.sent_at).toLocaleTimeString()}</div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Full session table */}
      <div className="card">
        <div className="section-header">
          <div className="section-title">Today's Full Log</div>
          <div className="section-sub">{sessions.length} sessions</div>
        </div>
        {sessions.length === 0 ? <div className="empty"><div className="empty-icon">📋</div>No sessions today</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Farmer</th><th>ID</th><th>Village</th><th>Time</th><th>Litres</th><th>Fat%</th><th>SNF%</th><th>Amount</th><th>Wait saved</th>
              </tr></thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id}>
                    <td><strong>{s.farmer_name}</strong></td>
                    <td><span className="badge badge-gray">{s.farmer_id?.slice(0, 8)}</span></td>
                    <td>{s.village || '—'}</td>
                    <td style={{ color: '#6b7280' }}>{new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{s.litres}</td>
                    <td>{s.fat}</td>
                    <td>{s.snf}</td>
                    <td><strong style={{ color: '#16a34a' }}>₹{s.amount}</strong></td>
                    <td><span className="badge badge-blue">-{s.wait_saved_min}m</span></td>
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
