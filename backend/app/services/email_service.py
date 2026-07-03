import smtplib
import os
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime


MAIL_EMAIL = os.environ.get('MAIL_EMAIL', '')
MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD', '')
MAIL_ADMIN = os.environ.get('MAIL_ADMIN', '')


def send_email(to_email: str, subject: str, html_body: str):
    if not MAIL_EMAIL or not MAIL_PASSWORD:
        print('[EMAIL] Email not configured, skipping.')
        return False
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = f'ISentinel Vault <{MAIL_EMAIL}>'
        msg['To'] = to_email
        msg.attach(MIMEText(html_body, 'html'))
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
            server.login(MAIL_EMAIL, MAIL_PASSWORD)
            server.sendmail(MAIL_EMAIL, to_email, msg.as_string())
        print(f'[EMAIL] Sent to {to_email}: {subject}')
        return True
    except Exception as e:
        print(f'[EMAIL] Failed: {e}')
        return False


def _base_template(title: str, content: str) -> str:
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f8fafc; margin: 0; padding: 0; }}
        .wrapper {{ max-width: 600px; margin: 40px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(14,165,233,0.10); }}
        .header {{ background: linear-gradient(135deg, #0ea5e9, #0284c7); padding: 32px 40px; text-align: center; }}
        .header h1 {{ color: white; margin: 0; font-size: 1.5rem; font-weight: 800; letter-spacing: -0.5px; }}
        .header p {{ color: rgba(255,255,255,0.8); margin: 6px 0 0; font-size: 0.85rem; }}
        .body {{ padding: 36px 40px; }}
        .body h2 {{ color: #1e293b; font-size: 1.2rem; margin: 0 0 16px; }}
        .body p {{ color: #475569; line-height: 1.7; margin: 0 0 12px; }}
        .alert-box {{ background: #f0f9ff; border-left: 4px solid #0ea5e9; border-radius: 8px; padding: 16px 20px; margin: 20px 0; }}
        .alert-box.high {{ background: #fff5f5; border-left-color: #ef4444; }}
        .alert-box.medium {{ background: #fffbeb; border-left-color: #f59e0b; }}
        .detail-row {{ display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 0.9rem; }}
        .detail-label {{ color: #94a3b8; font-weight: 500; }}
        .detail-value {{ color: #1e293b; font-weight: 600; }}
        .badge {{ display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 0.78rem; font-weight: 700; }}
        .badge.high {{ background: #fee2e2; color: #ef4444; }}
        .badge.medium {{ background: #fef3c7; color: #d97706; }}
        .badge.low {{ background: #dcfce7; color: #16a34a; }}
        .footer {{ background: #f8fafc; padding: 20px 40px; text-align: center; border-top: 1px solid #e2e8f0; }}
        .footer p {{ color: #94a3b8; font-size: 0.8rem; margin: 0; }}
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1>👁 ISentinelVault</h1>
          <p>Secure · Monitor · Protect</p>
        </div>
        <div class="body">
          <h2>{title}</h2>
          {content}
        </div>
        <div class="footer">
          <p>ISentinel Vault · Automated Security Alert · {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}</p>
        </div>
      </div>
    </body>
    </html>
    """


def send_alert_email(to_email: str, alert_type: str, severity: str, message: str, details: dict):
    severity_label = severity.upper()
    content = f"""
    <div class="alert-box {severity}">
      <strong>🚨 Security Alert Detected</strong><br>
      <span style="color:#64748b;font-size:0.9rem;">{message}</span>
    </div>
    <div style="margin-top:16px;">
      <div class="detail-row"><span class="detail-label">Alert Type</span><span class="detail-value">{alert_type.replace('_',' ')}</span></div>
      <div class="detail-row"><span class="detail-label">Severity</span><span class="badge {severity}">{severity_label}</span></div>
      <div class="detail-row"><span class="detail-label">Time</span><span class="detail-value">{datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}</span></div>
      {''.join(f'<div class="detail-row"><span class="detail-label">{k.replace("_"," ").title()}</span><span class="detail-value">{v}</span></div>' for k,v in details.items())}
    </div>
    <p style="margin-top:20px;font-size:0.88rem;color:#94a3b8;">
      Log in to ISentinel Vault to review this alert and take action.
    </p>
    """
    subject = f'[{severity_label}] ISentinel Alert: {alert_type.replace("_"," ")}'
    return send_email(to_email, subject, _base_template('Security Alert', content))


def send_login_notification(to_email: str, username: str, ip_address: str, user_agent: str):
    content = f"""
    <p>A successful login was detected on your ISentinel Vault account.</p>
    <div class="alert-box">
      <div class="detail-row"><span class="detail-label">Username</span><span class="detail-value">{username}</span></div>
      <div class="detail-row"><span class="detail-label">IP Address</span><span class="detail-value">{ip_address or 'Unknown'}</span></div>
      <div class="detail-row"><span class="detail-label">Device</span><span class="detail-value">{(user_agent or 'Unknown')[:60]}</span></div>
      <div class="detail-row"><span class="detail-label">Time</span><span class="detail-value">{datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}</span></div>
    </div>
    <p style="font-size:0.88rem;color:#94a3b8;">
      If this was not you, please change your password immediately and contact your administrator.
    </p>
    """
    return send_email(to_email, 'ISentinel Vault: New Login Detected', _base_template('Login Notification', content))


def send_file_shared_email(to_email: str, shared_by: str, filename: str, share_url: str, expires_at: str):
    content = f"""
    <p><strong>{shared_by}</strong> has shared a file with you via ISentinel Vault.</p>
    <div class="alert-box">
      <div class="detail-row"><span class="detail-label">File</span><span class="detail-value">{filename}</span></div>
      <div class="detail-row"><span class="detail-label">Shared By</span><span class="detail-value">{shared_by}</span></div>
      <div class="detail-row"><span class="detail-label">Expires</span><span class="detail-value">{expires_at}</span></div>
    </div>
    <div style="text-align:center;margin:24px 0;">
      <a href="{share_url}" style="background:#0ea5e9;color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700;font-size:0.95rem;">
        Download File
      </a>
    </div>
    <p style="font-size:0.85rem;color:#94a3b8;">
      Or copy this link: {share_url}
    </p>
    """
    return send_email(to_email, f'ISentinel Vault: {shared_by} shared a file with you', _base_template('File Shared With You', content))


def send_welcome_email(to_email: str, username: str, full_name: str):
    content = f"""
    <p>Welcome to <strong>ISentinel Vault</strong>, {full_name}!</p>
    <p>Your account has been created successfully. Here's what you can do:</p>
    <div class="alert-box">
      <p style="margin:0;">🔒 <strong>Upload & Encrypt Files</strong> — All files are AES-256 encrypted automatically</p>
    </div>
    <div class="alert-box">
      <p style="margin:0;">📊 <strong>Monitor Access</strong> — Real-time audit logs track every action</p>
    </div>
    <div class="alert-box">
      <p style="margin:0;">🔗 <strong>Secure Sharing</strong> — Share files with password protection and expiry</p>
    </div>
    <div class="alert-box">
      <p style="margin:0;">🛡️ <strong>Enable MFA</strong> — Add two-factor authentication for extra security</p>
    </div>
    <p style="margin-top:20px;">Your username is: <strong>{username}</strong></p>
    """
    return send_email(to_email, 'Welcome to ISentinel Vault!', _base_template('Welcome Aboard!', content))
