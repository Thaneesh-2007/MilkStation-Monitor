const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_FILE = path.join(__dirname, 'milk-data.json');

let _db = {
  farmers: [],
  operators: [],
  admins: [],
  sessions: [],
  center_status: [],
  tokens: [],        // "I am coming" declarations
  sms_log: []        // simulated SMS alerts
};

function load() {
  try {
    if (fs.existsSync(DB_FILE)) {
      _db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      if (!_db.tokens) _db.tokens = [];
      if (!_db.sms_log) _db.sms_log = [];
      if (!_db.operators) _db.operators = [];
      if (!_db.admins) _db.admins = [];
    } else {
      seed();
      save();
    }
  } catch (e) {
    console.error('DB load error:', e.message);
    seed();
    save();
  }
}

function save() {
  fs.writeFileSync(DB_FILE, JSON.stringify(_db, null, 2));
}

function seed() {
  const now = new Date();

  _db.farmers = [
    { id: uuidv4(), unique_id: 'FARM001', name: 'Murugesan K.', phone: '9876543210', village: 'Perundurai', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM002', name: 'Selvam R.', phone: '9876543211', village: 'Gobichettipalayam', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM003', name: 'Lakshmi P.', phone: '9876543212', village: 'Bhavani', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM004', name: 'Arumugam S.', phone: '9876543213', village: 'Sathyamangalam', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM005', name: 'Velu M.', phone: '9876543214', village: 'Perundurai', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM006', name: 'Rathi D.', phone: '9876543215', village: 'Erode', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM007', name: 'Kannan T.', phone: '9876543216', village: 'Bhavani', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM008', name: 'Meena S.', phone: '9876543217', village: 'Gobichettipalayam', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM009', name: 'Palani G.', phone: '9876543218', village: 'Erode', created_at: now.toISOString() },
    { id: uuidv4(), unique_id: 'FARM010', name: 'Sumathi V.', phone: '9876543219', village: 'Perundurai', created_at: now.toISOString() },
  ];

  _db.operators = [
    { id: uuidv4(), card_id: 'OP001', name: 'Rajan M.', phone: '9800000001', created_at: now.toISOString() },
    { id: uuidv4(), card_id: 'OP002', name: 'Selvi K.', phone: '9800000002', created_at: now.toISOString() },
  ];

  _db.admins = [
    { id: uuidv4(), email: 'admin@milkcenter.com', password: 'admin123', name: 'Center Admin', created_at: now.toISOString() },
  ];

  _db.center_status = [{
    id: 1, is_busy: 0, operator: 'System', note: '',
    people_at_center: 0,
    changed_at: now.toISOString()
  }];

  _db.tokens = [];
  _db.sessions = [];
  _db.sms_log = [];

  // Seed past sessions for analytics
  const hours = [5, 6, 6, 6, 7, 7, 7, 8];
  for (let d = 6; d >= 1; d--) {
    const count = Math.floor(Math.random() * 8) + 5;
    for (let i = 0; i < count; i++) {
      const farmer = _db.farmers[Math.floor(Math.random() * _db.farmers.length)];
      const litres = parseFloat((Math.random() * 25 + 8).toFixed(1));
      const fat = parseFloat((Math.random() * 2 + 3.5).toFixed(2));
      const snf = parseFloat((Math.random() * 1 + 8).toFixed(2));
      const amount = parseFloat((litres * (fat * 0.3 + snf * 0.2 + 3)).toFixed(2));
      const sessionDate = new Date(now.getTime() - d * 86400000);
      sessionDate.setHours(hours[Math.floor(Math.random() * hours.length)], Math.floor(Math.random() * 59), 0, 0);
      _db.sessions.push({
        id: uuidv4(), farmer_id: farmer.id, litres, fat, snf, amount,
        wait_saved_min: Math.floor(Math.random() * 15 + 5),
        created_at: sessionDate.toISOString()
      });
    }
  }

  console.log('✅ Database seeded');
  console.log('📋 Farmer IDs: FARM001 to FARM010');
  console.log('📋 Operator IDs: OP001, OP002');
  console.log('📋 Admin email: admin@milkcenter.com / admin123');
}

// ── helpers ──────────────────────────────────────────────────
function todayStr() { return new Date().toISOString().slice(0, 10); }
function isToday(d) { return d && d.slice(0, 10) === todayStr(); }

// ── AUTH ─────────────────────────────────────────────────────
function farmerLogin(unique_id) {
  return _db.farmers.find(f => f.unique_id === unique_id.toUpperCase().trim()) || null;
}
function operatorLogin(card_id) {
  return _db.operators.find(o => o.card_id === card_id.toUpperCase().trim()) || null;
}
function adminLogin(email, password) {
  return _db.admins.find(a => a.email === email.trim() && a.password === password) || null;
}

// ── STATUS ───────────────────────────────────────────────────
function getStatus() {
  return _db.center_status.slice().sort((a, b) => new Date(b.changed_at) - new Date(a.changed_at))[0]
    || { id: 0, is_busy: 0, operator: 'System', note: '', people_at_center: 0, changed_at: new Date().toISOString() };
}
function setStatus(is_busy, operator, note = '', people_at_center) {
  const prev = getStatus();
  const entry = {
    id: _db.center_status.length + 1,
    is_busy: is_busy ? 1 : 0,
    operator: operator || 'Operator',
    note,
    people_at_center: people_at_center !== undefined ? people_at_center : prev.people_at_center,
    changed_at: new Date().toISOString()
  };
  _db.center_status.push(entry);
  save();
  return entry;
}
function updatePeopleCount(count, operator) {
  const prev = getStatus();
  const entry = {
    id: _db.center_status.length + 1,
    is_busy: prev.is_busy,
    operator: operator || prev.operator,
    note: prev.note,
    people_at_center: Math.max(0, count),
    changed_at: new Date().toISOString()
  };
  _db.center_status.push(entry);
  save();
  return entry;
}
function getStatusHistory() {
  return [..._db.center_status].sort((a, b) => new Date(b.changed_at) - new Date(a.changed_at)).slice(0, 20);
}

// ── TOKENS ("I am coming") ───────────────────────────────────
function getActiveTokens() {
  const cutoff = new Date(Date.now() - 60 * 60 * 1000); // 1 hour window
  return _db.tokens.filter(t =>
    t.status === 'pending' && new Date(t.declared_at) > cutoff
  ).map(t => {
    const farmer = _db.farmers.find(f => f.id === t.farmer_id);
    return { ...t, farmer_name: farmer?.name || 'Unknown', village: farmer?.village };
  });
}
function addToken(farmer_id) {
  // Remove any existing pending token for this farmer
  _db.tokens = _db.tokens.filter(t => !(t.farmer_id === farmer_id && t.status === 'pending'));
  const token = {
    id: uuidv4(),
    farmer_id,
    declared_at: new Date().toISOString(),
    status: 'pending', // pending | arrived | no_show
    alert_sent: false
  };
  _db.tokens.push(token);
  save();
  const farmer = _db.farmers.find(f => f.id === farmer_id);
  return { ...token, farmer_name: farmer?.name, village: farmer?.village };
}
function cancelToken(farmer_id) {
  const token = _db.tokens.find(t => t.farmer_id === farmer_id && t.status === 'pending');
  if (token) { token.status = 'cancelled'; save(); }
  return token;
}
function markTokenArrived(farmer_id) {
  const token = _db.tokens.find(t => t.farmer_id === farmer_id && t.status === 'pending');
  if (token) { token.status = 'arrived'; token.arrived_at = new Date().toISOString(); save(); }
  return token;
}
function getFarmerToken(farmer_id) {
  return _db.tokens.find(t => t.farmer_id === farmer_id && t.status === 'pending') || null;
}

// ── SMS simulation ────────────────────────────────────────────
function sendSMS(phone, farmer_name, unique_id, message) {
  const log = {
    id: uuidv4(),
    phone, farmer_name, unique_id, message,
    sent_at: new Date().toISOString()
  };
  _db.sms_log.push(log);
  save();
  // In production: integrate Twilio here
  console.log(`\n📱 SMS → ${phone} (${farmer_name}): ${message}\n`);
  return log;
}
function getSMSLog() {
  return [..._db.sms_log].sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at)).slice(0, 30);
}

// ── Check no-show tokens every minute ────────────────────────
function checkNoShows(broadcast) {
  const now = Date.now();
  const TIMEOUT_MS = 25 * 60 * 1000; // 25 minutes

  _db.tokens.forEach(token => {
    if (token.status !== 'pending' || token.alert_sent) return;
    const age = now - new Date(token.declared_at).getTime();
    if (age >= TIMEOUT_MS) {
      token.status = 'no_show';
      token.alert_sent = true;
      const farmer = _db.farmers.find(f => f.id === token.farmer_id);
      if (farmer) {
        const status = getStatus();
        const msg = `Hi ${farmer.name} (ID: ${farmer.unique_id}), you said you were coming to the milk center but haven't arrived yet. The center is currently ${status.is_busy ? 'busy' : 'free'}. Please come soon or contact the center.`;
        sendSMS(farmer.phone, farmer.name, farmer.unique_id, msg);
        if (broadcast) broadcast({ type: 'NO_SHOW_ALERT', farmer_name: farmer.name, farmer_id: farmer.id });
      }
    }
  });
  save();
}

// ── SESSIONS ─────────────────────────────────────────────────
function getSessions(filter = {}) {
  let list = [..._db.sessions];
  if (filter.today) list = list.filter(s => isToday(s.created_at));
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return list.slice(0, filter.limit || 200).map(s => {
    const farmer = _db.farmers.find(f => f.id === s.farmer_id) || {};
    return { ...s, farmer_name: farmer.name || 'Unknown', phone: farmer.phone, village: farmer.village };
  });
}
function addSession(farmer_id, litres, fat, snf, wait_saved_min) {
  const fatV = fat || 4.0, snfV = snf || 8.5;
  const amount = parseFloat((litres * (fatV * 0.3 + snfV * 0.2 + 3)).toFixed(2));
  const s = {
    id: uuidv4(), farmer_id,
    litres: parseFloat(litres), fat: fatV, snf: snfV,
    wait_saved_min: wait_saved_min || 10, amount,
    created_at: new Date().toISOString()
  };
  _db.sessions.push(s);
  // Mark their token as arrived when session is logged
  markTokenArrived(farmer_id);
  save();
  const farmer = _db.farmers.find(f => f.id === farmer_id) || {};
  return { ...s, farmer_name: farmer.name || 'Unknown', village: farmer.village };
}
function getTodayCount() { return _db.sessions.filter(s => isToday(s.created_at)).length; }

// ── ANALYTICS ────────────────────────────────────────────────
function getSummary() {
  const today = _db.sessions.filter(s => isToday(s.created_at));
  const total_litres = today.reduce((a, s) => a + s.litres, 0);
  const avg_wait = today.length ? today.reduce((a, s) => a + s.wait_saved_min, 0) / today.length : 0;
  const total_amount = today.reduce((a, s) => a + s.amount, 0);
  const hourMap = {};
  today.forEach(s => { const h = new Date(s.created_at).getHours(); hourMap[h] = (hourMap[h] || 0) + 1; });
  const peakH = Object.entries(hourMap).sort((a, b) => b[1] - a[1])[0];
  const activeTokens = getActiveTokens();
  return {
    farmers_served: today.length,
    total_litres: parseFloat(total_litres.toFixed(1)),
    avg_wait_saved: Math.round(avg_wait),
    total_amount: parseFloat(total_amount.toFixed(2)),
    peak_hour: peakH ? `${peakH[0]}:00` : 'N/A',
    coming_count: activeTokens.length,
    people_at_center: getStatus().people_at_center
  };
}
function getHourly() {
  const today = _db.sessions.filter(s => isToday(s.created_at));
  const map = {};
  today.forEach(s => {
    const h = String(new Date(s.created_at).getHours()).padStart(2, '0');
    if (!map[h]) map[h] = { hour: h, count: 0, litres: 0 };
    map[h].count++; map[h].litres += s.litres;
  });
  return Object.values(map).sort((a, b) => a.hour.localeCompare(b.hour));
}
function getWeekly() {
  const cutoff = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const recent = _db.sessions.filter(s => s.created_at >= cutoff);
  const map = {};
  recent.forEach(s => {
    const day = s.created_at.slice(0, 10);
    if (!map[day]) map[day] = { day, total_litres: 0, farmer_count: 0, total_amount: 0, wait_sum: 0 };
    map[day].total_litres += s.litres; map[day].farmer_count++;
    map[day].total_amount += s.amount; map[day].wait_sum += s.wait_saved_min;
  });
  return Object.values(map).map(d => ({
    ...d,
    total_litres: parseFloat(d.total_litres.toFixed(1)),
    avg_wait_saved: d.farmer_count ? parseFloat((d.wait_sum / d.farmer_count).toFixed(1)) : 0
  })).sort((a, b) => a.day.localeCompare(b.day));
}
function getVillage() {
  const today = _db.sessions.filter(s => isToday(s.created_at));
  const map = {};
  today.forEach(s => {
    const farmer = _db.farmers.find(f => f.id === s.farmer_id);
    const v = farmer?.village || 'Unknown';
    if (!map[v]) map[v] = { village: v, count: 0, total_litres: 0 };
    map[v].count++; map[v].total_litres += s.litres;
  });
  return Object.values(map).sort((a, b) => b.count - a.count);
}

// ── FARMERS CRUD ──────────────────────────────────────────────
function getFarmers() { return [..._db.farmers].sort((a, b) => a.name.localeCompare(b.name)); }
function addFarmer(name, phone, village, unique_id) {
  const id = unique_id || `FARM${String(_db.farmers.length + 1).padStart(3, '0')}`;
  if (_db.farmers.find(f => f.unique_id === id)) return null;
  const f = { id: uuidv4(), unique_id: id, name, phone: phone || '', village: village || '', created_at: new Date().toISOString() };
  _db.farmers.push(f); save(); return f;
}
function deleteFarmer(id) { _db.farmers = _db.farmers.filter(f => f.id !== id); save(); }

load();

module.exports = {
  farmerLogin, operatorLogin, adminLogin,
  getStatus, setStatus, updatePeopleCount, getStatusHistory,
  getActiveTokens, addToken, cancelToken, markTokenArrived, getFarmerToken,
  sendSMS, getSMSLog,
  checkNoShows,
  getSessions, addSession, getTodayCount,
  getSummary, getHourly, getWeekly, getVillage,
  getFarmers, addFarmer, deleteFarmer,
};
