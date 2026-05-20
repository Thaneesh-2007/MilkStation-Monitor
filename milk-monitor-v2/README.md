# 🥛 MilkMonitor v2 — Smart Dairy Center Monitor

## What's new in v2
- ✅ Role-based login (Farmer / Operator / Admin)
- ✅ Live people count at center (operator updates, farmers see it)
- ✅ "I am coming" token system with live list
- ✅ 25-minute no-show SMS alert (simulated, console logged)
- ✅ Operator can mark farmers as arrived
- ✅ SMS alert log in operator + admin views

---

## Login credentials (demo)

| Role | Credential |
|---|---|
| Farmer | FARM001 to FARM010 |
| Operator | OP001 or OP002 |
| Admin | admin@milkcenter.com / admin123 |

---

## Setup

### Backend
```bash
cd backend
npm install
node server.js
```
Runs on http://localhost:4000. Auto-seeds DB on first run.

### Frontend (new terminal)
```bash
cd frontend
npm install
npm start
```
Opens http://localhost:3000

---

## How the "I am coming" system works

1. Farmer logs in → sees green/red status + how many people are at center
2. Before leaving home, farmer taps **"I am coming"**
3. All other farmers on the site immediately see their name in the "Who is coming" list
4. Operator sees the list and can tap **"Mark arrived"** when farmer reaches center
5. If farmer doesn't arrive in **25 minutes**, system automatically logs an SMS alert to their phone
6. SMS log visible to operator and admin

---

## How the people count works

- Operator taps **+** when a farmer enters the center physically
- Operator taps **−** when farmer leaves
- This number shows as **"X people at center now"** on every farmer's screen in real time via WebSocket

---

## SMS (production setup)

Currently SMS is simulated — messages are logged to console and stored in DB.
To enable real SMS, add Twilio in `backend/db.js`:

```js
// Replace the sendSMS function with:
const twilio = require('twilio')(ACCOUNT_SID, AUTH_TOKEN);
twilio.messages.create({ body: message, from: '+1...', to: `+91${phone}` });
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/farmer` | Login with unique_id |
| POST | `/api/auth/operator` | Login with card_id |
| POST | `/api/auth/admin` | Login with email+password |
| GET | `/api/status` | Current center status |
| POST | `/api/status` | Toggle busy/free |
| POST | `/api/status/count` | Update people at center count |
| GET | `/api/tokens` | Active "coming" tokens |
| POST | `/api/tokens` | Declare "I am coming" |
| DELETE | `/api/tokens/:id` | Cancel token |
| POST | `/api/tokens/:id/arrived` | Mark farmer arrived |
| GET | `/api/sms-log` | All SMS alerts sent |
| POST | `/api/sessions` | Log farmer visit |
| GET | `/api/analytics/summary` | Today's metrics |

## WebSocket Events

| Event | Description |
|---|---|
| `INIT` | Full state on connect |
| `STATUS_UPDATE` | Busy/free or count changed |
| `TOKEN_UPDATE` | Someone declared coming or cancelled |
| `NEW_SESSION` | Visit logged by operator |
| `NO_SHOW_ALERT` | Farmer didn't arrive in 25 mins |
