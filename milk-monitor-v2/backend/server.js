const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// ── WebSocket broadcast ──────────────────────────────────────
function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(msg); });
}

wss.on('connection', (ws) => {
  const status = db.getStatus();
  const tokens = db.getActiveTokens();
  const todayCount = db.getTodayCount();
  ws.send(JSON.stringify({ type: 'INIT', status, tokens, todayCount }));
  ws.on('error', () => {});
});

// ── Auth ─────────────────────────────────────────────────────
app.post('/api/auth/farmer', (req, res) => {
  const { unique_id } = req.body;
  if (!unique_id) return res.status(400).json({ error: 'unique_id required' });
  const farmer = db.farmerLogin(unique_id);
  if (!farmer) return res.status(401).json({ error: 'Invalid farmer ID. Check with your center.' });
  res.json({ success: true, role: 'farmer', user: farmer });
});

app.post('/api/auth/operator', (req, res) => {
  const { card_id } = req.body;
  if (!card_id) return res.status(400).json({ error: 'card_id required' });
  const op = db.operatorLogin(card_id);
  if (!op) return res.status(401).json({ error: 'Invalid operator card ID.' });
  res.json({ success: true, role: 'operator', user: op });
});

app.post('/api/auth/admin', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const admin = db.adminLogin(email, password);
  if (!admin) return res.status(401).json({ error: 'Invalid email or password.' });
  res.json({ success: true, role: 'admin', user: { ...admin, password: undefined } });
});

// ── Status ───────────────────────────────────────────────────
app.get('/api/status', (req, res) => {
  const summary = db.getSummary();
  res.json({ status: db.getStatus(), todayCount: db.getTodayCount(), summary });
});

app.post('/api/status', (req, res) => {
  const { is_busy, operator, note, people_at_center } = req.body;
  const newStatus = db.setStatus(is_busy, operator, note, people_at_center);
  const tokens = db.getActiveTokens();
  broadcast({ type: 'STATUS_UPDATE', status: newStatus, tokens, todayCount: db.getTodayCount() });
  res.json({ success: true, status: newStatus });
});

app.post('/api/status/count', (req, res) => {
  const { count, operator } = req.body;
  if (count === undefined) return res.status(400).json({ error: 'count required' });
  const newStatus = db.updatePeopleCount(count, operator);
  broadcast({ type: 'STATUS_UPDATE', status: newStatus, tokens: db.getActiveTokens(), todayCount: db.getTodayCount() });
  res.json({ success: true, status: newStatus });
});

app.get('/api/status/history', (req, res) => res.json(db.getStatusHistory()));

// ── Tokens ("I am coming") ───────────────────────────────────
app.get('/api/tokens', (req, res) => {
  res.json(db.getActiveTokens());
});

app.post('/api/tokens', (req, res) => {
  const { farmer_id } = req.body;
  if (!farmer_id) return res.status(400).json({ error: 'farmer_id required' });
  const token = db.addToken(farmer_id);
  const tokens = db.getActiveTokens();
  broadcast({ type: 'TOKEN_UPDATE', tokens });
  res.json({ success: true, token });
});

app.delete('/api/tokens/:farmer_id', (req, res) => {
  db.cancelToken(req.params.farmer_id);
  const tokens = db.getActiveTokens();
  broadcast({ type: 'TOKEN_UPDATE', tokens });
  res.json({ success: true });
});

app.post('/api/tokens/:farmer_id/arrived', (req, res) => {
  db.markTokenArrived(req.params.farmer_id);
  const tokens = db.getActiveTokens();
  broadcast({ type: 'TOKEN_UPDATE', tokens });
  res.json({ success: true });
});

// ── SMS log ──────────────────────────────────────────────────
app.get('/api/sms-log', (req, res) => res.json(db.getSMSLog()));

// ── Sessions ─────────────────────────────────────────────────
app.get('/api/sessions/today', (req, res) => res.json(db.getSessions({ today: true })));
app.get('/api/sessions/all', (req, res) => res.json(db.getSessions({ limit: 100 })));
app.post('/api/sessions', (req, res) => {
  const { farmer_id, litres, fat, snf, wait_saved_min } = req.body;
  if (!farmer_id || !litres) return res.status(400).json({ error: 'farmer_id and litres required' });
  const session = db.addSession(farmer_id, litres, fat, snf, wait_saved_min);
  const tokens = db.getActiveTokens();
  broadcast({ type: 'NEW_SESSION', session, todayCount: db.getTodayCount(), tokens });
  res.json({ success: true, session });
});

// ── Farmers ──────────────────────────────────────────────────
app.get('/api/farmers', (req, res) => res.json(db.getFarmers()));
app.post('/api/farmers', (req, res) => {
  const { name, phone, village, unique_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const farmer = db.addFarmer(name, phone, village, unique_id);
  if (!farmer) return res.status(400).json({ error: 'That unique ID already exists' });
  res.json({ success: true, farmer });
});
app.delete('/api/farmers/:id', (req, res) => {
  db.deleteFarmer(req.params.id);
  res.json({ success: true });
});

// ── Analytics ─────────────────────────────────────────────────
app.get('/api/analytics/summary', (req, res) => res.json(db.getSummary()));
app.get('/api/analytics/hourly', (req, res) => res.json(db.getHourly()));
app.get('/api/analytics/weekly', (req, res) => res.json(db.getWeekly()));
app.get('/api/analytics/village', (req, res) => res.json(db.getVillage()));

// ── No-show check every 60 seconds ───────────────────────────
setInterval(() => {
  db.checkNoShows(broadcast);
}, 60 * 1000);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`\n🚀 MilkMonitor v2 backend on http://localhost:${PORT}`);
  console.log('📋 Farmer login IDs: FARM001 to FARM010');
  console.log('📋 Operator IDs: OP001, OP002');
  console.log('📋 Admin: admin@milkcenter.com / admin123\n');
});
