import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';
import { User, Shield, Key, Smartphone } from 'lucide-react';
import './Shared.css';
import './Profile.css';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [profileForm, setProfileForm] = useState({ full_name: user?.full_name||'', email: user?.email||'' });
  const [passForm, setPassForm] = useState({ current_password:'', new_password:'', confirm:'' });
  const [mfaQr, setMfaQr] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [saving, setSaving] = useState(false);

  const saveProfile = async e => {
    e.preventDefault(); setSaving(true);
    try { const res = await api.put('/users/profile', profileForm); setUser(res.data.user); toast.success('Profile updated!'); }
    catch (err) { toast.error(err.response?.data?.error||'Update failed'); } finally { setSaving(false); }
  };
  const changePass = async e => {
    e.preventDefault();
    if (passForm.new_password !== passForm.confirm) { toast.error('Passwords do not match'); return; }
    setSaving(true);
    try { await api.post('/auth/change-password', { current_password: passForm.current_password, new_password: passForm.new_password }); toast.success('Password changed!'); setPassForm({current_password:'',new_password:'',confirm:''}); }
    catch (err) { toast.error(err.response?.data?.error||'Failed'); } finally { setSaving(false); }
  };
  const setupMfa = async () => { const res = await api.post('/auth/mfa/setup'); setMfaQr(res.data.qr_code); };
  const verifyMfa = async () => {
    try { await api.post('/auth/mfa/verify', { code: mfaCode }); toast.success('MFA enabled!'); setUser({...user, mfa_enabled:true}); setMfaQr(null); setMfaCode(''); }
    catch { toast.error('Invalid code'); }
  };

  return (
    <div className="profile">
      <div className="page-header"><div><h2>My Profile</h2><p>Manage your account settings and security</p></div></div>
      <div className="profile-grid">
        <div className="card">
          <div className="card-header"><User size={18}/><h3>Personal Information</h3></div>
          <div className="profile-avatar-section">
            <div className="profile-avatar">{user?.username?.[0]?.toUpperCase()}</div>
            <div><h3>{user?.full_name}</h3><p>{user?.is_admin?'Administrator':'User'} · {user?.email}</p></div>
          </div>
          <form onSubmit={saveProfile} className="profile-form">
            <div className="form-group"><label>Full Name</label><input value={profileForm.full_name} onChange={e=>setProfileForm({...profileForm,full_name:e.target.value})} /></div>
            <div className="form-group"><label>Email Address</label><input type="email" value={profileForm.email} onChange={e=>setProfileForm({...profileForm,email:e.target.value})} /></div>
            <button type="submit" className="btn-primary-sm" disabled={saving}>{saving?'Saving...':'Save Changes'}</button>
          </form>
        </div>
        <div className="card">
          <div className="card-header"><Key size={18}/><h3>Change Password</h3></div>
          <form onSubmit={changePass} className="profile-form">
            <div className="form-group"><label>Current Password</label><input type="password" value={passForm.current_password} onChange={e=>setPassForm({...passForm,current_password:e.target.value})} required /></div>
            <div className="form-group"><label>New Password</label><input type="password" value={passForm.new_password} onChange={e=>setPassForm({...passForm,new_password:e.target.value})} required /></div>
            <div className="form-group"><label>Confirm New Password</label><input type="password" value={passForm.confirm} onChange={e=>setPassForm({...passForm,confirm:e.target.value})} required /></div>
            <button type="submit" className="btn-primary-sm" disabled={saving}>Update Password</button>
          </form>
        </div>
        <div className="card">
          <div className="card-header"><Smartphone size={18}/><h3>Two-Factor Authentication</h3></div>
          <div className="mfa-status"><Shield size={20} color={user?.mfa_enabled?'#22c55e':'#94a3b8'}/><span className={`mfa-state ${user?.mfa_enabled?'enabled':'disabled'}`}>MFA is {user?.mfa_enabled?'Enabled':'Disabled'}</span></div>
          {!user?.mfa_enabled && !mfaQr && <button className="btn-primary-sm" onClick={setupMfa}><Smartphone size={16}/> Enable MFA</button>}
          {mfaQr && (
            <div className="mfa-setup">
              <p>Scan this QR code with Google Authenticator or Authy:</p>
              <img src={mfaQr} alt="MFA QR Code" className="qr-img" />
              <div className="form-group"><label>Enter verification code</label><input value={mfaCode} onChange={e=>setMfaCode(e.target.value)} placeholder="6-digit code" maxLength={6} /></div>
              <button className="btn-primary-sm" onClick={verifyMfa}>Verify & Enable</button>
            </div>
          )}
          {user?.mfa_enabled && <p className="mfa-note">MFA is active. Your account is protected.</p>}
        </div>
        <div className="card">
          <div className="card-header"><Shield size={18}/><h3>Account Information</h3></div>
          <div className="info-rows">
            {[{label:'Username',val:user?.username},{label:'Account Type',val:user?.is_admin?'Administrator':'Standard User'},{label:'Last Login',val:user?.last_login?new Date(user.last_login).toLocaleString():'N/A'},{label:'Member Since',val:user?.created_at?new Date(user.created_at).toLocaleDateString():'N/A'}].map((r,i)=>(
              <div key={i} className="info-row"><span>{r.label}</span><strong>{r.val}</strong></div>
            ))}
            <div className="info-row"><span>Roles</span><div className="roles-wrap">{user?.roles?.map(r=><span key={r} className="role-chip">{r}</span>)}</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}
