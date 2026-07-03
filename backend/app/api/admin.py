from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.user import User, Role, UserRole
from app.models.file import File
from app.models.audit import AuditLog
from app.models.alert import Alert
from datetime import datetime, timedelta
from sqlalchemy import func

admin_bp = Blueprint('admin', __name__)


def require_admin():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user or not user.is_admin:
        return None, jsonify({'error': 'Admin access required'}), 403
    return user, None, None


@admin_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def dashboard():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    total_users = User.query.count()
    active_users = User.query.filter_by(is_active=True).count()
    total_files = File.query.filter_by(is_deleted=False).count()
    unresolved_alerts = Alert.query.filter_by(is_resolved=False).count()

    since = datetime.utcnow() - timedelta(days=1)
    recent_logins = AuditLog.query.filter(
        AuditLog.action == 'LOGIN_SUCCESS',
        AuditLog.timestamp >= since
    ).count()

    high_risk = AuditLog.query.filter(
        AuditLog.risk_score >= 7,
        AuditLog.timestamp >= since
    ).count()

    return jsonify({
        'total_users': total_users,
        'active_users': active_users,
        'total_files': total_files,
        'unresolved_alerts': unresolved_alerts,
        'recent_logins_24h': recent_logins,
        'high_risk_events_24h': high_risk
    }), 200


@admin_bp.route('/users/<int:target_id>/toggle', methods=['POST'])
@jwt_required()
def toggle_user(target_id):
    user_id = int(get_jwt_identity())
    admin = User.query.get(user_id)
    if not admin.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    target = User.query.get(target_id)
    if not target:
        return jsonify({'error': 'User not found'}), 404

    target.is_active = not target.is_active
    db.session.commit()
    status = 'activated' if target.is_active else 'deactivated'
    return jsonify({'message': f'User {status}', 'user': target.to_dict()}), 200


@admin_bp.route('/users/<int:target_id>/role', methods=['POST'])
@jwt_required()
def assign_role(target_id):
    user_id = int(get_jwt_identity())
    admin = User.query.get(user_id)
    if not admin.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json()
    role = Role.query.filter_by(name=data.get('role')).first()
    if not role:
        return jsonify({'error': 'Role not found'}), 404

    existing = UserRole.query.filter_by(user_id=target_id, role_id=role.id).first()
    if not existing:
        db.session.add(UserRole(user_id=target_id, role_id=role.id))
        db.session.commit()

    return jsonify({'message': 'Role assigned'}), 200


@admin_bp.route('/seed', methods=['POST'])
def seed_data():
    # Only run once to set up roles and admin user
    if Role.query.first():
        return jsonify({'message': 'Already seeded'}), 200

    roles = [
        Role(name='admin', description='Full system access',
             permissions={'all': True}),
        Role(name='manager', description='Manage files and users',
             permissions={'files': True, 'users': True}),
        Role(name='viewer', description='View and download files',
             permissions={'files': {'read': True}})
    ]
    for r in roles:
        db.session.add(r)
    db.session.flush()

    admin = User(
        username='admin',
        email='admin@sentinel.com',
        full_name='System Administrator',
        is_admin=True,
        is_active=True
    )
    admin.set_password('Admin@123456')
    db.session.add(admin)
    db.session.flush()

    admin_role = Role.query.filter_by(name='admin').first()
    db.session.add(UserRole(user_id=admin.id, role_id=admin_role.id))
    db.session.commit()

    return jsonify({
        'message': 'Seeded successfully',
        'admin_email': 'admin@sentinel.com',
        'admin_password': 'Admin@123456'
    }), 201

@admin_bp.route('/users/pending', methods=['GET'])
@jwt_required()
def get_pending_users():
    user_id = int(get_jwt_identity())
    admin = User.query.get(user_id)
    if not admin.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    pending = User.query.filter_by(is_approved=False, is_active=True).all()
    return jsonify({'pending_users': [u.to_dict() for u in pending]}), 200


@admin_bp.route('/users/<int:target_id>/approve', methods=['POST'])
@jwt_required()
def approve_user(target_id):
    user_id = int(get_jwt_identity())
    admin = User.query.get(user_id)
    if not admin.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    target = User.query.get(target_id)
    if not target:
        return jsonify({'error': 'User not found'}), 404

    target.is_approved = True
    db.session.commit()

    try:
        from app.services.email_service import send_email
        send_email(
            target.email,
            'ISentinel Vault: Your Account Has Been Approved',
            f"""<div style="font-family:sans-serif;padding:24px">
            <h2 style="color:#22c55e">Account Approved!</h2>
            <p>Hello {target.full_name},</p>
            <p>Your ISentinel Vault account has been approved by an administrator.</p>
            <p>You can now log in at <a href="http://localhost:3000/login">ISentinel Vault</a></p>
            <p>Username: <strong>{target.username}</strong></p>
            </div>"""
        )
    except Exception as e:
        print(f'Approval email failed: {e}')

    return jsonify({'message': 'User approved', 'user': target.to_dict()}), 200


@admin_bp.route('/users/<int:target_id>/reject', methods=['POST'])
@jwt_required()
def reject_user(target_id):
    user_id = int(get_jwt_identity())
    admin = User.query.get(user_id)
    if not admin.is_admin:
        return jsonify({'error': 'Admin access required'}), 403

    target = User.query.get(target_id)
    if not target:
        return jsonify({'error': 'User not found'}), 404

    target.is_active = False
    db.session.commit()

    try:
        from app.services.email_service import send_email
        send_email(
            target.email,
            'ISentinel Vault: Account Registration Update',
            f"""<div style="font-family:sans-serif;padding:24px">
            <h2 style="color:#ef4444">Account Not Approved</h2>
            <p>Hello {target.full_name},</p>
            <p>Unfortunately your ISentinel Vault account registration was not approved.</p>
            <p>Please contact your administrator for more information.</p>
            </div>"""
        )
    except Exception as e:
        print(f'Rejection email failed: {e}')

    return jsonify({'message': 'User rejected'}), 200
