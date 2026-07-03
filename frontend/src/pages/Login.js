import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'react-toastify';
import './Auth.css';
import Logo from '../components/Logo';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', mfa_code: '' });
  const [showPass, setShowPass] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loading, setLoading] = useState(false);
  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await login(form.email, form.password, mfaRequired ? form.mfa_code : null);
      if (res.mfa_required) { setMfaRequired(true); toast.info('Enter your MFA code'); }
      else { toast.success('Welcome back!'); navigate('/dashboard'); }
    } catch (err) {
      const data = err.response?.data;
      if (data?.pending_approval) {
        toast.warning('Your account is pending admin approval. You will receive an email once approved.');
      } else {
        toast.error(data?.error || 'Login failed');
      }
    }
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
          <div className="feature-item"> AES-256 Encryption</div>
          <div className="feature-item"> Real-Time Threat Detection</div>
          <div className="feature-item"> Full Audit Trails</div>
          <div className="feature-item"> Role-Based Access Control</div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-card-header">
            <Shield size={36} color="#0ea5e9" />
            <h2>Sign In</h2>
            <p>Access your secure vault</p>
          </div>
          <form onSubmit={submit} className="auth-form">
            {!mfaRequired ? (
              <>
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" name="email" value={form.email} onChange={handle} placeholder="you@example.com" required />
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <div className="input-icon-wrap">
                    <input type={showPass ? 'text' : 'password'} name="password" value={form.password} onChange={handle} placeholder="••••••••" required />
                    <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="form-group">
                <label>MFA Code</label>
                <input type="text" name="mfa_code" value={form.mfa_code} onChange={handle} placeholder="6-digit code" maxLength={6} required />
                <small>Enter the code from your authenticator app</small>
              </div>
            )}
            <button type="submit" className="btn-primary btn-full" disabled={loading}>
              {loading ? 'Signing in...' : <><LogIn size={18} /> Sign In</>}
            </button>
          </form>
          <p className="auth-footer">Don't have an account? <Link to="/register">Register here</Link></p>
        </div>
      </div>
    </div>
  );
}
