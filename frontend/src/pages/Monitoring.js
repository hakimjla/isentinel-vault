import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Activity, AlertTriangle, CheckCircle, Filter, FileDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './Shared.css';
import './Monitoring.css';

export default function Monitoring() {
  const [logs, setLogs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    const params = new URLSearchParams({ page, per_page: 15 });
    if (actionFilter) params.append('action', actionFilter);
    Promise.all([api.get(`/monitoring/logs?${params}`), api.get('/monitoring/alerts'), api.get('/monitoring/stats')])
      .then(([l, a, s]) => { setLogs(l.data.logs); setTotalPages(l.data.pages); setAlerts(a.data.alerts.filter(x => !x.is_resolved).slice(0,6)); setStats(s.data); })
      .finally(() => setLoading(false));
  };
  useEffect(() => { loadData(); }, [page, actionFilter]);

  const exportPDF = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/monitoring/export-pdf?days=7`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit_report_${new Date().toISOString().slice(0,10)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { alert('Export failed'); }
  };

  const resolveAlert = async id => { await api.post(`/monitoring/alerts/${id}/resolve`); loadData(); };
  const severityColor = s => s === 'high' ? '#ef4444' : s === 'medium' ? '#f59e0b' : '#22c55e';
  const actions = ['FILE_UPLOAD','FILE_DOWNLOAD','FILE_DELETE','LOGIN_SUCCESS','LOGIN_FAILED','SHARE_CREATED'];

  return (
    <div className="monitoring">
      <div className="page-header">
        <div><h2>Access Monitoring</h2><p>Real-time audit logs and anomaly detection</p></div>
        <button className="btn-primary-sm" onClick={exportPDF}>
          <FileDown size={16} /> Export PDF
        </button>
      </div>
      <div className="mini-stats">
        {[{label:'Total Events (7d)',val:stats?.total_actions??0,color:'#0ea5e9'},{label:'Uploads',val:stats?.uploads??0,color:'#22c55e'},{label:'Downloads',val:stats?.downloads??0,color:'#8b5cf6'},{label:'Failed Logins',val:stats?.failed_logins??0,color:'#f59e0b'},{label:'High Risk',val:stats?.high_risk_events??0,color:'#ef4444'}].map((m,i) => (
          <div key={i} className="mini-stat" style={{borderTopColor:m.color}}>
            <span className="mini-val" style={{color:m.color}}>{m.val}</span>
            <span className="mini-label">{m.label}</span>
          </div>
        ))}
      </div>
      <div className="monitoring-grid">
        <div className="card">
          <div className="card-header"><Activity size={18}/><h3>Daily Activity</h3></div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={stats?.activity_chart||[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
              <XAxis dataKey="date" tick={{fontSize:10,fill:'#94a3b8'}}/>
              <YAxis tick={{fontSize:10,fill:'#94a3b8'}}/>
              <Tooltip contentStyle={{background:'white',border:'1px solid #e2e8f0',borderRadius:8}}/>
              <Bar dataKey="count" fill="#0ea5e9" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="card-header"><AlertTriangle size={18}/><h3>Active Alerts ({alerts.length})</h3></div>
          {alerts.length===0 ? <div className="empty-state"><CheckCircle size={28} color="#22c55e"/><p>All clear!</p></div> : (
            <div className="alert-list">
              {alerts.map(a => (
                <div key={a.id} className="alert-row">
                  <div className="alert-left"><div className="alert-dot" style={{background:severityColor(a.severity)}}/><div><div className="alert-type">{a.alert_type.replace(/_/g,' ')}</div><div className="alert-msg">{a.message}</div></div></div>
                  <button className="resolve-btn" onClick={() => resolveAlert(a.id)}>Resolve</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <Activity size={18}/><h3>Audit Logs</h3>
          <div className="filter-wrap"><Filter size={14}/>
            <select value={actionFilter} onChange={e=>{setActionFilter(e.target.value);setPage(1);}}>
              <option value="">All Actions</option>
              {actions.map(a=><option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="page-loading">Loading logs...</div> : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>User</th><th>Action</th><th>Resource</th><th>IP Address</th><th>Status</th><th>Risk</th><th>Time</th></tr></thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.id}>
                      <td><strong>{log.user||'System'}</strong></td>
                      <td><span className="action-badge">{log.action}</span></td>
                      <td>{log.resource_name||'—'}</td>
                      <td>{log.ip_address||'—'}</td>
                      <td><span className={`status-badge ${log.status}`}>{log.status}</span></td>
                      <td><span className={`risk-badge risk-${log.risk_score>=7?'high':log.risk_score>=4?'med':'low'}`}>{log.risk_score}/10</span></td>
                      <td className="time-cell">{new Date(log.timestamp).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)}>Next →</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
