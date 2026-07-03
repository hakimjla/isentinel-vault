from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.audit import AuditLog
from app.models.alert import Alert, AlertRule
from app.models.user import User
from sqlalchemy import func
from datetime import datetime, timedelta

monitoring_bp = Blueprint('monitoring', __name__)


@monitoring_bp.route('/logs', methods=['GET'])
@jwt_required()
def get_audit_logs():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    action_filter = request.args.get('action')
    days = request.args.get('days', 7, type=int)

    query = AuditLog.query
    if not user.is_admin:
        query = query.filter_by(user_id=user_id)

    since = datetime.utcnow() - timedelta(days=days)
    query = query.filter(AuditLog.timestamp >= since)

    if action_filter:
        query = query.filter(AuditLog.action == action_filter)

    query = query.order_by(AuditLog.timestamp.desc())
    paginated = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'logs': [log.to_dict() for log in paginated.items],
        'total': paginated.total,
        'pages': paginated.pages,
        'current_page': page
    }), 200


@monitoring_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_stats():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    since = datetime.utcnow() - timedelta(days=7)
    query = AuditLog.query.filter(AuditLog.timestamp >= since)
    if not user.is_admin:
        query = query.filter_by(user_id=user_id)

    total_actions = query.count()
    uploads = query.filter_by(action='FILE_UPLOAD').count()
    downloads = query.filter_by(action='FILE_DOWNLOAD').count()
    failed_logins = query.filter_by(action='LOGIN_FAILED').count()
    high_risk = query.filter(AuditLog.risk_score >= 7).count()

    # Activity per day
    activity = db.session.query(
        func.date(AuditLog.timestamp).label('date'),
        func.count(AuditLog.id).label('count')
    ).filter(AuditLog.timestamp >= since)
    if not user.is_admin:
        activity = activity.filter(AuditLog.user_id == user_id)
    activity = activity.group_by(func.date(AuditLog.timestamp)).all()

    return jsonify({
        'total_actions': total_actions,
        'uploads': uploads,
        'downloads': downloads,
        'failed_logins': failed_logins,
        'high_risk_events': high_risk,
        'activity_chart': [
            {'date': str(row.date), 'count': row.count} for row in activity
        ]
    }), 200


@monitoring_bp.route('/alerts', methods=['GET'])
@jwt_required()
def get_alerts():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    query = Alert.query
    if not user.is_admin:
        query = query.filter_by(user_id=user_id)

    alerts = query.order_by(Alert.created_at.desc()).limit(50).all()
    return jsonify({'alerts': [a.to_dict() for a in alerts]}), 200


@monitoring_bp.route('/alerts/<int:alert_id>/resolve', methods=['POST'])
@jwt_required()
def resolve_alert(alert_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    alert = Alert.query.get(alert_id)
    if not alert:
        return jsonify({'error': 'Alert not found'}), 404

    alert.is_resolved = True
    alert.resolved_at = datetime.utcnow()
    db.session.commit()
    return jsonify({'message': 'Alert resolved'}), 200


@monitoring_bp.route('/rules', methods=['GET'])
@jwt_required()
def get_alert_rules():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    rules = AlertRule.query.all()
    return jsonify({'rules': [
        {
            'id': r.id,
            'name': r.name,
            'rule_type': r.rule_type,
            'threshold': r.threshold,
            'time_window': r.time_window,
            'is_active': r.is_active
        } for r in rules
    ]}), 200


@monitoring_bp.route('/rules', methods=['POST'])
@jwt_required()
def create_alert_rule():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json()
    rule = AlertRule(
        name=data['name'],
        rule_type=data['rule_type'],
        threshold=data.get('threshold', 10),
        time_window=data.get('time_window', 60),
        is_active=True
    )
    db.session.add(rule)
    db.session.commit()
    return jsonify({'message': 'Rule created', 'rule_id': rule.id}), 201

@monitoring_bp.route('/geo/<ip_address>', methods=['GET'])
@jwt_required()
def get_ip_geo(ip_address):
    from app.services.geo_service import get_ip_info
    info = get_ip_info(ip_address)
    return jsonify(info), 200


@monitoring_bp.route('/geo-summary', methods=['GET'])
@jwt_required()
def geo_summary():
    from app.services.geo_service import get_ip_info
    from app.models.user import User
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    from datetime import timedelta
    since = datetime.utcnow() - timedelta(days=7)
    query = AuditLog.query.filter(AuditLog.timestamp >= since)
    if not user.is_admin:
        query = query.filter_by(user_id=user_id)
    logs = query.with_entities(AuditLog.ip_address).distinct().all()
    results = []
    seen = set()
    for log in logs:
        ip = log.ip_address
        if ip and ip not in seen:
            seen.add(ip)
            info = get_ip_info(ip)
            results.append({'ip': ip, **info})
    return jsonify({'locations': results}), 200


@monitoring_bp.route('/export-pdf', methods=['GET'])
@jwt_required()
def export_audit_pdf():
    from flask import send_file
    from app.services.pdf_service import generate_audit_pdf
    from app.models.user import User
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    days = request.args.get('days', 7, type=int)
    since = datetime.utcnow() - timedelta(days=days)
    query = AuditLog.query.filter(AuditLog.timestamp >= since)
    if not user.is_admin:
        query = query.filter_by(user_id=user_id)
    logs = query.order_by(AuditLog.timestamp.desc()).all()
    log_data = [l.to_dict() for l in logs]
    filters = {'period': f'Last {days} days'}
    pdf_buffer = generate_audit_pdf(
        log_data,
        filters=filters,
        generated_by=user.username
    )
    filename = f'audit_report_{datetime.utcnow().strftime("%Y%m%d_%H%M")}.pdf'
    return send_file(
        pdf_buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=filename
    )


@monitoring_bp.route('/heatmap', methods=['GET'])
@jwt_required()
def get_heatmap():
    from app.models.user import User
    from sqlalchemy import func, cast, Date
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    since = datetime.utcnow().replace(month=1, day=1, hour=0, minute=0, second=0)
    query = db.session.query(
        cast(AuditLog.timestamp, Date).label('date'),
        func.count(AuditLog.id).label('count')
    ).filter(AuditLog.timestamp >= since)
    if not user.is_admin:
        query = query.filter(AuditLog.user_id == user_id)
    results = query.group_by(cast(AuditLog.timestamp, Date)).all()
    heatmap = [{'date': str(r.date), 'count': r.count} for r in results]
    return jsonify({'heatmap': heatmap}), 200


@monitoring_bp.route('/notifications', methods=['GET'])
@jwt_required()
def get_notifications():
    from app.models.user import User
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    query = Alert.query
    if not user.is_admin:
        query = query.filter_by(user_id=user_id)
    alerts = query.order_by(Alert.created_at.desc()).limit(20).all()
    unread = query.filter_by(is_resolved=False).count()
    return jsonify({
        'notifications': [a.to_dict() for a in alerts],
        'unread_count': unread
    }), 200


@monitoring_bp.route('/notifications/<int:alert_id>/read', methods=['POST'])
@jwt_required()
def mark_notification_read(alert_id):
    alert = Alert.query.get(alert_id)
    if not alert:
        return jsonify({'error': 'Not found'}), 404
    alert.is_resolved = True
    from app import db
    db.session.commit()
    return jsonify({'message': 'Marked as read'}), 200


@monitoring_bp.route('/notifications/read-all', methods=['POST'])
@jwt_required()
def mark_all_read():
    from app import db
    from app.models.user import User
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    query = Alert.query.filter_by(is_resolved=False)
    if not user.is_admin:
        query = query.filter_by(user_id=user_id)
    query.update({'is_resolved': True})
    db.session.commit()
    return jsonify({'message': 'All marked as read'}), 200
