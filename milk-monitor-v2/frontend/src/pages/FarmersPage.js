import React, { useEffect, useState } from 'react';

export default function FarmersPage() {
  const [farmers, setFarmers] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '', village: '', unique_id: '' });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const load = () => fetch('/api/farmers').then(r => r.json()).then(setFarmers).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/farmers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) { setForm({ name: '', phone: '', village: '', unique_id: '' }); load(); }
      else alert(data.error);
    } finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this farmer?')) return;
    await fetch(`/api/farmers/${id}`, { method: 'DELETE' });
    load();
  };

  const filtered = farmers.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.unique_id.toLowerCase().includes(search.toLowerCase()) ||
    (f.village || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-title">Farmer Registry</div>
      <p className="page-sub">Manage all registered farmers. Their unique ID is what they use to log in.</p>

      <div className="grid2">
        <div className="card">
          <div className="card-title">Add new farmer</div>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label className="form-label">Full name *</label>
              <input className="form-input" placeholder="e.g. Murugesan K." value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Unique ID (login ID) — leave blank to auto-assign</label>
              <input className="form-input" placeholder="e.g. FARM011" value={form.unique_id} onChange={e => setForm(p => ({ ...p, unique_id: e.target.value.toUpperCase() }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone number (for SMS alerts)</label>
              <input className="form-input" placeholder="9876543210" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Village</label>
              <input className="form-input" placeholder="e.g. Perundurai" value={form.village} onChange={e => setForm(p => ({ ...p, village: e.target.value }))} />
            </div>
            <button className="btn btn-blue" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? 'Adding...' : '+ Add Farmer'}
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
          <div className="metric" style={{ borderTop: '3px solid #2563eb' }}>
            <div className="metric-label">Total Registered</div>
            <div className="metric-value">{farmers.length}</div>
            <div className="metric-sub">farmers in this center</div>
          </div>
          <div className="card">
            <div className="card-title">Villages</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {[...new Set(farmers.map(f => f.village).filter(Boolean))].map(v => (
                <span key={v} className="badge badge-blue">{v} ({farmers.filter(f => f.village === v).length})</span>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">Login instructions for farmers</div>
            <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.7 }}>
              Each farmer logs in using their <strong>Unique ID</strong> (e.g. FARM001). Share this ID with them at registration. They only need this ID — no password needed.
            </p>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="section-header">
          <div className="section-title">All Farmers ({filtered.length})</div>
          <input className="form-input" style={{ width: 200, padding: '6px 10px', fontSize: 13 }}
            placeholder="Search name, ID, village..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>#</th><th>Unique ID</th><th>Name</th><th>Phone</th><th>Village</th><th>Registered</th><th></th>
            </tr></thead>
            <tbody>
              {filtered.map((f, i) => (
                <tr key={f.id}>
                  <td style={{ color: '#9ca3af' }}>{i + 1}</td>
                  <td><span className="badge badge-blue">{f.unique_id}</span></td>
                  <td><strong>{f.name}</strong></td>
                  <td style={{ color: '#6b7280' }}>{f.phone || '—'}</td>
                  <td>{f.village ? <span className="badge badge-gray">{f.village}</span> : '—'}</td>
                  <td style={{ color: '#9ca3af', fontSize: 12 }}>{new Date(f.created_at).toLocaleDateString('en-IN')}</td>
                  <td>
                    <button onClick={() => handleDelete(f.id)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 13 }}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
