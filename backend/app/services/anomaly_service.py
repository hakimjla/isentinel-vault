from app import db
from app.models.audit import AuditLog
from app.models.alert import Alert
from app.models.user import User
from datetime import datetime, timedelta
import os


def check_anomalies(user_id, action, resource_id, ip_address):
    _check_bulk_downloads(user_id, ip_address)
    _check_off_hours(user_id, action)


def _send_alert_notification(user_id, alert_type, severity, message, details):
    try:
        from app.services.email_service import send_alert_email
        admin_email = os.environ.get('MAIL_ADMIN', '')
        user = User.query.get(user_id)
        if user and user.email:
            send_alert_email(user.email, alert_type, severity, message, details)
        if admin_email:
            send_alert_email(admin_email, alert_type, severity, message, details)
    except Exception as e:
        print(f'[ALERT EMAIL] Failed: {e}')


def _check_bulk_downloads(user_id, ip_address):
    since = datetime.utcnow() - timedelta(minutes=10)
    count = AuditLog.query.filter(
        AuditLog.user_id == user_id,
        AuditLog.action == 'FILE_DOWNLOAD',
        AuditLog.timestamp >= since
    ).count()
    if count >= 10:
        existing = Alert.query.filter(
            Alert.user_id == user_id,
            Alert.alert_type == 'BULK_DOWNLOAD',
            Alert.is_resolved == False,
            Alert.created_at >= since
        ).first()
        if not existing:
            alert = Alert(
                user_id=user_id,
                alert_type='BULK_DOWNLOAD',
                severity='high',
                message=f'Bulk download detected: {count} files in 10 minutes',
                details={'count': count, 'ip': ip_address}
            )
            db.session.add(alert)
            db.session.commit()
            _send_alert_notification(user_id, 'BULK_DOWNLOAD', 'high',
                f'Bulk download detected: {count} files in 10 minutes',
                {'count': count, 'ip_address': ip_address})


def _check_off_hours(user_id, action):
    now = datetime.utcnow()
    if now.hour < 6 or now.hour > 22:
        alert = Alert(
            user_id=user_id,
            alert_type='OFF_HOURS_ACCESS',
            severity='medium',
            message=f'File access outside business hours at {now.strftime("%H:%M UTC")}',
            details={'hour': now.hour, 'action': action}
        )
        db.session.add(alert)
        db.session.commit()
        _send_alert_notification(user_id, 'OFF_HOURS_ACCESS', 'medium',
            f'File access outside business hours at {now.strftime("%H:%M UTC")}',
            {'hour': now.hour, 'action': action})
