import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { Share2, Link, XCircle, Clock, Download } from 'lucide-react';
import './Shared.css';
import './Sharing.css';

export default function Sharing() {
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/sharing/my-links')
      .then(r => setShares(r.data.shares || []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const revoke = async id => {
    if (!window.confirm('Revoke this share link?')) return;
    try { await api.post(`/sharing/${id}/revoke`); toast.success('Link revoked'); load(); }
    catch { toast.error('Failed to revoke'); }
  };

  const copyLink = token => {
    const url = `${window.location.origin}/api/sharing/access/${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied!');
  };

  const isExpired = s => s.expires_at && new Date(s.expires_at) < new Date();
  const statusOf = s => {
    if (!s.is_active) return { label: 'Revoked', cls: 'revoked' };
    if (isExpired(s)) return { label: 'Expired', cls: 'expired' };
    if (s.max_downloads && s.download_count >= s.max_downloads) return { label: 'Limit Reached', cls: 'expired' };
    return { label: 'Active', cls: 'active' };
  };

  if (loading) return <div className="page-loading">Loading...</div>;
  if (error) return <div className="page-loading" style={{color:"red"}}>Error: {error}</div>;

  return (
    <div className="sharing">
      <div className="page-header">
        <div><h2>Secure Sharing</h2><p>Manage your shared file links</p></div>
      </div>
      <div className="sharing-info-cards">
        <div className="info-card"><Share2 size={20} color="#0ea5e9"/><div><strong>Total Links</strong><span>{shares.length}</span></div></div>
        <div className="info-card"><Link size={20} color="#22c55e"/><div><strong>Active Links</strong><span>{shares.filter(s=>s.is_active&&!isExpired(s)).length}</span></div></div>
        <div className="info-card"><Download size={20} color="#8b5cf6"/><div><strong>Total Downloads</strong><span>{shares.reduce((a,s)=>a+s.download_count,0)}</span></div></div>
      </div>
      <div className="card">
        <div className="card-header"><Share2 size={18}/><h3>Share Links</h3><small style={{marginLeft:"auto",color:"var(--gray-400)"}}>Create links from File Manager</small></div>
        {shares.length === 0 ? (
          <div className="empty-state"><Share2 size={36} color="#94a3b8"/><p>No share links yet.</p></div>
        ) : (
          <div className="share-grid">
            {shares.map(s => {
              const status = statusOf(s);
              return (
                <div key={s.id} className={`share-card ${status.cls}`}>
                  <div className="share-card-top">
                    <div className="share-token"><Link size={14}/><span>...{s.token.slice(-12)}</span></div>
                    <span className={`share-status ${status.cls}`}>{status.label}</span>
                  </div>
                  <div className="share-meta">
                    <div className="share-meta-item"><Clock size={13}/><span>Expires: {s.expires_at ? new Date(s.expires_at).toLocaleString() : 'Never'}</span></div>
                    <div className="share-meta-item"><Download size={13}/><span>{s.download_count} / {s.max_downloads||'∞'} downloads</span></div>
                  </div>
                  <div className="share-card-actions">
                    {status.cls==='active' && <button className="btn-copy" onClick={()=>copyLink(s.token)}>Copy Link</button>}
                    {s.is_active && <button className="btn-revoke" onClick={()=>revoke(s.id)}><XCircle size={14}/> Revoke</button>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
