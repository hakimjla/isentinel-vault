import React, { useState, useRef, useEffect } from 'react';
import { Bell, X, CheckCheck, AlertTriangle, Shield, Clock } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import './NotificationBell.css';

const severityColor = s => {
  if (s === 'high') return '#ef4444';
  if (s === 'medium') return '#f59e0b';
  return '#22c55e';
};

export default function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const handleClick = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const timeAgo = dateStr => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return mins + 'm ago';
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + 'h ago';
    return Math.floor(hours / 24) + 'd ago';
  };

  return (
    <div className="notif-wrap" ref={ref}>
      <button
        className={unreadCount > 0 ? 'notif-bell-btn has-unread' : 'notif-bell-btn'}
        onClick={() => setOpen(!open)}
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-header">
            <div className="notif-title">
              <Bell size={16} />
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span className="notif-count-badge">{unreadCount} new</span>
              )}
            </div>
            <div className="notif-header-actions">
              {unreadCount > 0 && (
                <button className="mark-all-btn" onClick={markAllRead}>
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
              <button className="notif-close-btn" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="notif-empty">
                <Bell size={32} color="#cbd5e1" />
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  className={n.is_resolved ? 'notif-item' : 'notif-item unread'}
                  onClick={() => !n.is_resolved && markRead(n.id)}
                >
                  <div className="notif-severity-bar"
                    style={{ background: severityColor(n.severity) }} />
                  <div className="notif-item-icon"
                    style={{ background: severityColor(n.severity) + '20' }}>
                    {n.severity === 'high'
                      ? <AlertTriangle size={14} color="#ef4444" />
                      : <Shield size={14} color={severityColor(n.severity)} />}
                  </div>
                  <div className="notif-item-content">
                    <div className="notif-item-title">
                      {n.alert_type ? n.alert_type.replace(/_/g, ' ') : 'Alert'}
                      {!n.is_resolved && <span className="unread-dot" />}
                    </div>
                    <div className="notif-item-msg">{n.message}</div>
                    <div className="notif-item-time">
                      <Clock size={11} />
                      {timeAgo(n.created_at)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="notif-footer">
            <a href="/monitoring" onClick={() => setOpen(false)}>
              View all in Monitoring
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
