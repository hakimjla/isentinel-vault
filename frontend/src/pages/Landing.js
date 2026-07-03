import React from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import {
  Shield, Lock, Eye, Activity, Share2,
  Users, FileCheck, Bell, ChevronRight,
  CheckCircle, Globe, Key
} from 'lucide-react';
import './Landing.css';

export default function Landing() {
  const navigate = useNavigate();

  const features = [
    { icon: <Lock size={28} />, title: 'AES-256 Encryption', desc: 'Every file is encrypted before storage. Your data is unreadable without your key.' },
    { icon: <Eye size={28} />, title: 'Real-Time Monitoring', desc: 'Every access event is logged instantly with user, IP address, timestamp and risk score.' },
    { icon: <Activity size={28} />, title: 'Anomaly Detection', desc: 'Automatic alerts on bulk downloads, off-hours access and suspicious geographic activity.' },
    { icon: <Users size={28} />, title: 'Role-Based Access', desc: 'Assign administrator, manager or viewer roles to control exactly who can do what.' },
    { icon: <Share2 size={28} />, title: 'Secure Sharing', desc: 'Share files with password-protected, time-limited links and download limits.' },
    { icon: <Bell size={28} />, title: 'Instant Alerts', desc: 'Get notified in-app and by email the moment suspicious activity is detected.' },
    { icon: <FileCheck size={28} />, title: 'Audit Reports', desc: 'Export full audit logs as professional PDF reports for compliance and review.' },
    { icon: <Globe size={28} />, title: 'Geographic Insight', desc: 'See where your files are being accessed from on a live geographic map.' },
    { icon: <Key size={28} />, title: 'Multi-Factor Auth', desc: 'Protect accounts with TOTP-based two-factor authentication for every login.' },
  ];

  const stats = [
    { value: 'AES-256', label: 'Military-Grade Encryption' },
    { value: '100%', label: 'Access Events Logged' },
    { value: 'Real-Time', label: 'Threat Detection' },
    { value: 'RBAC', label: 'Access Control Model' },
  ];

  const steps = [
    { num: '01', title: 'Request Access', desc: 'Register your account. An administrator reviews and approves your identity before you can log in.' },
    { num: '02', title: 'Upload & Encrypt', desc: 'Drag and drop files. ISentinel Vault encrypts everything automatically before it reaches storage.' },
    { num: '03', title: 'Monitor Activity', desc: 'Every download, share, and login is tracked. Anomalies are flagged and you are alerted instantly.' },
    { num: '04', title: 'Stay in Control', desc: 'Manage users, review audit trails, export reports, and revoke access from the Admin Panel.' },
  ];

  return (
    <div className="landing">

      {/* NAV */}
      <nav className="land-nav">
        <Logo size={36} showText={true} textColor="white" />
        <div className="land-nav-actions">
          <button className="land-btn-ghost" onClick={() => navigate('/login')}>Sign In</button>
          <button className="land-btn-solid" onClick={() => navigate('/register')}>Get Started</button>
        </div>
      </nav>

      {/* HERO */}
      <section className="land-hero">
        <div className="hero-badge">
          <Shield size={14} /> Enterprise-Grade Security
        </div>
        <h1 className="hero-title">
          Your Intellectual Property<br />
          <span className="hero-accent">Deserves a Vault</span>
        </h1>
        <p className="hero-sub">
          ISentinel Vault is a cloud-native file storage system with real-time access monitoring,
          AES-256 encryption, anomaly detection, and full audit trails — built to protect what matters most.
        </p>
        <div className="hero-actions">
          <button className="land-btn-solid land-btn-lg" onClick={() => navigate('/register')}>
            Start Protecting Files <ChevronRight size={18} />
          </button>
          <button className="land-btn-outline-white land-btn-lg" onClick={() => navigate('/login')}>
            Sign In to Your Vault
          </button>
        </div>
        <div className="hero-trust">
          <CheckCircle size={14} color="#86efac" /> No credit card required
          <span className="trust-sep">·</span>
          <CheckCircle size={14} color="#86efac" /> Admin approval required for security
          <span className="trust-sep">·</span>
          <CheckCircle size={14} color="#86efac" /> All files encrypted by default
        </div>
      </section>

      {/* STATS BAND */}
      <section className="land-stats">
        {stats.map((s, i) => (
          <div key={i} className="stat-item">
            <span className="stat-val">{s.value}</span>
            <span className="stat-lbl">{s.label}</span>
          </div>
        ))}
      </section>

      {/* FEATURES */}
      <section className="land-features">
        <div className="section-label">Features</div>
        <h2 className="section-title">Security Built Into Every Layer</h2>
        <p className="section-sub">
          ISentinel Vault does not bolt security on afterwards. Every feature — from upload to sharing —
          is designed with protection at its core.
        </p>
        <div className="features-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <h3 className="feature-title">{f.title}</h3>
              <p className="feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="land-how">
        <div className="section-label">How It Works</div>
        <h2 className="section-title">From Registration to Full Control</h2>
        <div className="steps-grid">
          {steps.map((s, i) => (
            <div key={i} className="step-card">
              <div className="step-num">{s.num}</div>
              <h3 className="step-title">{s.title}</h3>
              <p className="step-desc">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BAND */}
      <section className="land-cta">
        <div className="cta-inner">
          <Shield size={48} color="white" opacity={0.3} />
          <h2>Ready to Secure Your Intellectual Property?</h2>
          <p>Join ISentinel Vault and get full visibility and control over every file you store.</p>
          <button className="land-btn-solid land-btn-lg" onClick={() => navigate('/register')}>
            Create Your Account <ChevronRight size={18} />
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="land-footer">
        <Logo size={28} showText={true} textColor="white" />
        <p>ISentinel Vault — Cloud-Native File Storage with Real-Time Access Monitoring</p>
        <p className="footer-copy">© 2026 NDIFON ABDUL HAKIM MBIIMENYUY · Bachelor of Technology, IUC</p>
      </footer>

    </div>
  );
}
