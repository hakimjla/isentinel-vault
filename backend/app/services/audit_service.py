from app import db
from app.models.audit import AuditLog
from datetime import datetime


def log_action(user_id, action, resource_type=None, resource_id=None,
               resource_name=None, ip_address=None, user_agent=None,
               status='success', details=None):
    risk_score = _calculate_risk(action, status, details or {})
    log = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        resource_name=resource_name,
        ip_address=ip_address,
        user_agent=user_agent,
        status=status,
        details=details or {},
        risk_score=risk_score,
        timestamp=datetime.utcnow()
    )
    db.session.add(log)
    db.session.commit()
    return log


def _calculate_risk(action, status, details):
    score = 0
    if status == 'failed':
        score += 3
    if action in ['FILE_DELETE', 'LOGIN_FAILED', 'SHARE_CREATED']:
        score += 3
    if action == 'FILE_DOWNLOAD':
        if details.get('file_size', 0) > 50 * 1024 * 1024:
            score += 2
    return min(score, 10)
