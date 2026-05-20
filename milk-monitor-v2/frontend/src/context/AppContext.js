import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('milk_user')); } catch { return null; }
  });
  const [status, setStatus] = useState({ is_busy: 0, operator: 'System', people_at_center: 0 });
  const [tokens, setTokens] = useState([]);
  const [todayCount, setTodayCount] = useState(0);
  const [connected, setConnected] = useState(false);
  const [toasts, setToasts] = useState([]);
  const wsRef = useRef(null);
  const reconnRef = useRef(null);

  const toast = useCallback((msg, type = 'info') => {
    const id = Date.now();
    setToasts(p => [{ id, msg, type }, ...p].slice(0, 4));
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), 4500);
  }, []);

  const connectWS = useCallback(() => {
    const ws = new WebSocket('ws://localhost:4000');
    wsRef.current = ws;
    ws.onopen = () => { setConnected(true); clearTimeout(reconnRef.current); };
    ws.onclose = () => { setConnected(false); reconnRef.current = setTimeout(connectWS, 3000); };
    ws.onerror = () => ws.close();
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === 'INIT') {
        setStatus(data.status); setTokens(data.tokens || []); setTodayCount(data.todayCount || 0);
      }
      if (data.type === 'STATUS_UPDATE') {
        setStatus(data.status); setTokens(data.tokens || []); setTodayCount(data.todayCount || 0);
        toast(data.status.is_busy ? `🔴 Center marked BUSY by ${data.status.operator}` : `🟢 Center is FREE — ${data.status.operator}`, data.status.is_busy ? 'error' : 'success');
      }
      if (data.type === 'TOKEN_UPDATE') {
        setTokens(data.tokens || []);
      }
      if (data.type === 'NEW_SESSION') {
        setTodayCount(data.todayCount); setTokens(data.tokens || []);
        toast(`✅ ${data.session.farmer_name} — ${data.session.litres}L logged`, 'success');
      }
      if (data.type === 'NO_SHOW_ALERT') {
        toast(`⚠️ SMS sent to ${data.farmer_name} — no show after 25 mins`, 'warning');
      }
    };
  }, [toast]);

  useEffect(() => { connectWS(); return () => { clearTimeout(reconnRef.current); wsRef.current?.close(); }; }, [connectWS]);

  const login = async (role, credentials) => {
    const res = await fetch(`/api/auth/${role}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    const u = { ...data.user, role };
    setUser(u);
    sessionStorage.setItem('milk_user', JSON.stringify(u));
    return u;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('milk_user');
  };

  return (
    <AppContext.Provider value={{ user, login, logout, status, tokens, todayCount, connected, toasts, toast }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
