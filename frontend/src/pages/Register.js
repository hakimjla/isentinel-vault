import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, UserPlus } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../services/api';
import './Auth.css';
import Logo from '../components/Logo';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', full_name: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return; }
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      await api.post('/auth/register', { username: form.username, email: form.email, full_name: form.full_name, password: form.password });
      toast.success('Account created! Please log in.');
      navigate('/login');
    } catch (err) { toast.error(err.response?.data?.error || 'Registration failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
  <Logo size={64} showText={true} textColor="white" />
  <p style={{marginTop: 16}}>Cloud-Native File Storage with Real-Time Access Monitoring for Intellectual Property Protection</p>
</div>
        <div className="auth-features">
          <div className="feature-item">🔒 AES-256 Encryption</div>
          <div className="feature-item">🛡️ Real-Time Threat Detection</div>
          <div className="feature-item">📊 Full Audit Trails</div>
          <div className="feature-item">🔑 Role-Based Access Control</div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-card-header">
            <Shield size={36} color="#0ea5e9" />
            <h2>Create Account</h2>
            <p>Join ISentinel Vault</p>
          </div>
          <form onSubmit={submit} className="auth-form">
            <div className="form-row">
              <div className="form-group"><label>Username</label><input name="username" value={form.username} onChange={handle} placeholder="username" required /></div>
              <div className="form-group"><label>Full Name</label><input name="full_name" value={form.full_name} onChange={handle} placeholder="John Doe" required /></div>
            </div>
            <div className="form-group"><label>Email Address</label><input type="email" name="email" value={form.email} onChange={handle} placeholder="you@example.com" required /></div>
            <div className="form-row">
              <div className="form-group"><label>Password</label><input type="password" name="password" value={form.password} onChange={handle} placeholder="Min 8 chars" required /></div>
              <div className="form-group"><label>Confirm Password</label><input type="password" name="confirm" value={form.confirm} onChange={handle} placeholder="Repeat password" required /></div>
            </div>
            <button type="submit" className="btn-primary btn-full" disabled={loading}>
              {loading ? 'Creating...' : <><UserPlus size={18} /> Create Account</>}
            </button>
          </form>
          <p className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
}
