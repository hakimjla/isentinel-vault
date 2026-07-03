import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { UploadCloud, Download, ShieldAlert, TrendingUp, AlertTriangle, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './Shared.css';
import './Dashboard.css';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/monitoring/stats'), api.get('/monitoring/alerts'), api.get('/monitoring/logs?per_page=5')])
      .then(([s, a, l]) => { setStats(s.data); setAlerts(a.data.alerts.slice(0, 4)); setLogs(l.data.logs); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading">Loading dashboard...</div>;
  const cards = [
    { label: 'Total Actions', value: stats?.total_actions ?? 0, icon: <TrendingUp size={22} />, color: 'blue' },
    { label: 'Uploads (7d)', value: stats?.uploads ?? 0, icon: <UploadCloud size={22} />, color: 'green' },
    { label: 'Downloads (7d)', value: stats?.downloads ?? 0, icon: <Download size={22} />, color: 'sky' },
    { label: 'High Risk Events', value: stats?.high_risk_events ?? 0, icon: <ShieldAlert size={22} />, color: 'red' },
  ];
  const severityColor = s => s === 'high' ? '#ef4444' : s === 'medium' ? '#f59e0b' : '#22c55e';

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h2>Welcome back, {user?.full_name || user?.username} 👋</h2>
          <p>Here's your security overview for the last 7 days</p>
        </div>
      </div>
      <div className="stat-grid">
        {cards.map((c, i) => (
          <div key={i} className={`stat-card stat-${c.color}`}>
            <div className="stat-icon">{c.icon}</div>
            <div className="stat-info"><span className="stat-value">{c.value}</span><span className="stat-label">{c.label}</span></div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="card chart-card">
          <div className="card-header"><TrendingUp size={18} /><h3>Activity Over Time</h3></div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={stats?.activity_chart || []}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8 }} />
              <Area type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={2} fill="url(#colorCount)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="card alerts-card">
          <div className="card-header"><AlertTriangle size={18} /><h3>Recent Alerts</h3></div>
          {alerts.length === 0 ? (
            <div className="empty-state"><ShieldAlert size={32} color="#22c55e" /><p>No active alerts</p></div>
          ) : (
            <div className="alert-list">
              {alerts.map(a => (
                <div key={a.id} className="alert-item">
                  <div className="alert-dot" style={{ background: severityColor(a.severity) }} />
                  <div className="alert-content"><span className="alert-type">{a.alert_type.replace(/_/g, ' ')}</span><span className="alert-msg">{a.message}</span></div>
                  <span className="alert-badge" style={{ background: severityColor(a.severity) + '20', color: severityColor(a.severity) }}>{a.severity}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header"><FileText size={18} /><h3>Recent Activity</h3></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Action</th><th>Resource</th><th>IP Address</th><th>Risk</th><th>Time</th></tr></thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  <td><span className="action-badge">{log.action}</span></td>
                  <td>{log.resource_name || '—'}</td>
                  <td>{log.ip_address || '—'}</td>
                  <td><span className={`risk-badge risk-${log.risk_score >= 7 ? 'high' : log.risk_score >= 4 ? 'med' : 'low'}`}>{log.risk_score}/10</span></td>
                  <td className="time-cell">{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
