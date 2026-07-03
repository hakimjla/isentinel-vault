import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { Users, Shield, ToggleLeft, ToggleRight, BarChart2 } from 'lucide-react';
import './Shared.css';
import './AdminPanel.css';

export default function AdminPanel() {
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState('overview');
  const [pendingUsers, setPendingUsers] = useState([]);

  useEffect(() => {
    api.get('/admin/dashboard').then(r => setDashboard(r.data));
    api.get('/users/').then(r => setUsers(r.data.users));
    api.get('/admin/users/pending').then(r => setPendingUsers(r.data.pending_users || []));
  }, []);

  const approveUser = async id => {
    try {
      await api.post('/admin/users/' + id + '/approve');
      setPendingUsers(prev => prev.filter(u => u.id !== id));
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_approved: true } : u));
      const { toast } = await import('react-toastify');
      toast.success('User approved and notified by email');
    } catch { alert('Failed to approve user'); }
  };

  const rejectUser = async id => {
    if (!window.confirm('Reject this user? They will be notified by email.')) return;
    try {
      await api.post('/admin/users/' + id + '/reject');
      setPendingUsers(prev => prev.filter(u => u.id !== id));
      const { toast } = await import('react-toastify');
      toast.success('User rejected');
    } catch { alert('Failed to reject user'); }
  };

  const toggleUser = async id => {
    try { const res = await api.post(`/admin/users/${id}/toggle`); toast.success(res.data.message); setUsers(prev => prev.map(u => u.id===id ? res.data.user : u)); } catch { toast.error('Failed'); }
  };
  const assignRole = async (userId, role) => {
    try { await api.post(`/admin/users/${userId}/role`, { role }); toast.success(`Role "${role}" assigned`); } catch { toast.error('Failed to assign role'); }
  };

  const overviewCards = dashboard ? [
    {label:'Total Users',val:dashboard.total_users,color:'#0ea5e9'},
    {label:'Active Users',val:dashboard.active_users,color:'#22c55e'},
    {label:'Total Files',val:dashboard.total_files,color:'#8b5cf6'},
    {label:'Unresolved Alerts',val:dashboard.unresolved_alerts,color:'#ef4444'},
    {label:'Logins (24h)',val:dashboard.recent_logins_24h,color:'#f59e0b'},
    {label:'High Risk (24h)',val:dashboard.high_risk_events_24h,color:'#ef4444'},
  ] : [];

  return (
    <div className="admin-panel">
      <div className="page-header"><div><h2>Admin Panel</h2><p>System management and oversight</p></div></div>
      <div className="admin-tabs">
        {[{id:'overview',icon:<BarChart2 size={16}/>,label:'Overview'},{id:'pending',icon:<Users size={16}/>,label:'Pending Approval' + (pendingUsers.length > 0 ? ' (' + pendingUsers.length + ')' : '')},{id:'users',icon:<Users size={16}/>,label:'User Management'}].map(t => (
          <button key={t.id} className={`tab-btn ${tab===t.id?'active':''}`} onClick={()=>setTab(t.id)}>{t.icon}{t.label}</button>
        ))}
      </div>
      {tab==='overview' && (
        <div className="overview-grid">
          {overviewCards.map((c,i) => (
            <div key={i} className="overview-card" style={{borderTopColor:c.color}}>
              <span className="ov-val" style={{color:c.color}}>{c.val??'—'}</span>
              <span className="ov-label">{c.label}</span>
            </div>
          ))}
        </div>
      )}
      {tab==='pending' && (
        <div className="card">
          <div className="card-header"><Users size={18}/><h3>Pending Approval ({pendingUsers.length})</h3></div>
          {pendingUsers.length === 0 ? (
            <div className="empty-state"><Users size={36} color="#94a3b8"/><p>No pending users</p></div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>User</th><th>Email</th><th>Registered</th><th>Actions</th></tr></thead>
                <tbody>
                  {pendingUsers.map(u => (
                    <tr key={u.id}>
                      <td><div className="user-cell"><div className="user-avatar">{u.username[0].toUpperCase()}</div><div><div className="user-uname">{u.username}</div><div className="user-fname">{u.full_name}</div></div></div></td>
                      <td>{u.email}</td>
                      <td className="time-cell">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="action-btns">
                          <button className="btn-primary-sm" style={{padding:'6px 14px',fontSize:'0.82rem'}} onClick={() => approveUser(u.id)}>Approve</button>
                          <button className="icon-action del" onClick={() => rejectUser(u.id)}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab==='users' && (
        <div className="card">
          <div className="card-header"><Users size={18}/><h3>All Users ({users.length})</h3></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>User</th><th>Email</th><th>Roles</th><th>MFA</th><th>Last Login</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td><div className="user-cell"><div className="user-avatar">{u.username[0].toUpperCase()}</div><div><div className="user-uname">{u.username}</div><div className="user-fname">{u.full_name}</div></div></div></td>
                    <td>{u.email}</td>
                    <td><div className="roles-wrap">{u.roles.map(r=><span key={r} className="role-chip">{r}</span>)}</div></td>
                    <td><span className={`mfa-badge ${u.mfa_enabled?'on':'off'}`}>{u.mfa_enabled?'Enabled':'Disabled'}</span></td>
                    <td className="time-cell">{u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never'}</td>
                    <td><span className={`status-badge ${u.is_active?'success':'failed'}`}>{u.is_active?'Active':'Inactive'}</span></td>
                    <td>
                      <div className="action-btns">
                        <button className="icon-action dl" onClick={()=>toggleUser(u.id)}>{u.is_active?<ToggleRight size={15}/>:<ToggleLeft size={15}/>}</button>
                        <select className="role-select" onChange={e=>{if(e.target.value) assignRole(u.id,e.target.value); e.target.value='';}} defaultValue="">
                          <option value="" disabled>Assign role</option>
                          {['admin','manager','viewer'].map(r=><option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
