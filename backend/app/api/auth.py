from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app import db
from app.models.user import User, Role, UserRole
from app.services.audit_service import log_action
import pyotp
import qrcode
import io
import base64
from datetime import datetime

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    required = ['username', 'email', 'password', 'full_name']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already taken'}), 409
    user = User(username=data['username'], email=data['email'], full_name=data['full_name'])
    user.set_password(data['password'])
    viewer_role = Role.query.filter_by(name='viewer').first()
    db.session.add(user)
    db.session.flush()
    if viewer_role:
        db.session.add(UserRole(user_id=user.id, role_id=viewer_role.id))
    db.session.commit()
    log_action(user.id, 'USER_REGISTERED', 'user', str(user.id), user.username, request.remote_addr, request.headers.get('User-Agent'))
    try:
        from app.services.email_service import send_welcome_email, send_email
        import os
        admin_email = os.environ.get('MAIL_ADMIN', '')
        if admin_email:
            send_email(
                admin_email,
                'ISentinel Vault: New User Registration Pending Approval',
                f'''<div style="font-family:sans-serif;padding:24px">
                <h2 style="color:#0ea5e9">New User Registration</h2>
                <p>A new user has registered and is awaiting your approval:</p>
                <table style="border-collapse:collapse;width:100%;margin:16px 0">
                    <tr><td style="padding:8px;background:#f0f9ff;font-weight:600">Username</td><td style="padding:8px">{user.username}</td></tr>
                    <tr><td style="padding:8px;background:#f0f9ff;font-weight:600">Email</td><td style="padding:8px">{user.email}</td></tr>
                    <tr><td style="padding:8px;background:#f0f9ff;font-weight:600">Full Name</td><td style="padding:8px">{user.full_name}</td></tr>
                </table>
                <p>Please log in to the Admin Panel to approve or reject this user.</p>
                </div>'''
            )
    except Exception as e:
        print(f'Admin notification email failed: {e}')
    return jsonify({'message': 'Registration successful', 'user': user.to_dict()}), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data.get('email')).first()
    if not user or not user.check_password(data.get('password', '')):
        log_action(None, 'LOGIN_FAILED', 'auth', None, data.get('email'), request.remote_addr, request.headers.get('User-Agent'), status='failed')
        return jsonify({'error': 'Invalid credentials'}), 401
    if not user.is_active:
        return jsonify({'error': 'Account is deactivated'}), 403

    if not user.is_approved:
        return jsonify({'error': 'Your account is pending admin approval. Please wait for an administrator to approve your account.', 'pending_approval': True}), 403
    if user.mfa_enabled:
        mfa_code = data.get('mfa_code')
        if not mfa_code:
            return jsonify({'mfa_required': True, 'message': 'MFA code required'}), 200
        totp = pyotp.TOTP(user.mfa_secret)
        if not totp.verify(mfa_code):
            return jsonify({'error': 'Invalid MFA code'}), 401
    user.last_login = datetime.utcnow()
    user.last_login_ip = request.remote_addr
    db.session.commit()
    access_token = create_access_token(identity=str(user.id))
    log_action(user.id, 'LOGIN_SUCCESS', 'auth', str(user.id), user.username, request.remote_addr, request.headers.get('User-Agent'))
    try:
        from app.services.email_service import send_login_notification
        send_login_notification(user.email, user.username, request.remote_addr, request.headers.get('User-Agent'))
    except Exception as e:
        print(f'Login email failed: {e}')
    return jsonify({'access_token': access_token, 'user': user.to_dict()}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'user': user.to_dict()}), 200


@auth_bp.route('/mfa/setup', methods=['POST'])
@jwt_required()
def setup_mfa():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    secret = pyotp.random_base32()
    user.mfa_secret = secret
    db.session.commit()
    totp = pyotp.TOTP(secret)
    uri = totp.provisioning_uri(name=user.email, issuer_name='ISentinel Vault')
    qr = qrcode.make(uri)
    buf = io.BytesIO()
    qr.save(buf, format='PNG')
    qr_b64 = base64.b64encode(buf.getvalue()).decode()
    return jsonify({'secret': secret, 'qr_code': f'data:image/png;base64,{qr_b64}'}), 200


@auth_bp.route('/mfa/verify', methods=['POST'])
@jwt_required()
def verify_mfa():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    data = request.get_json()
    totp = pyotp.TOTP(user.mfa_secret)
    if totp.verify(data.get('code', '')):
        user.mfa_enabled = True
        db.session.commit()
        return jsonify({'message': 'MFA enabled successfully'}), 200
    return jsonify({'error': 'Invalid code'}), 400


@auth_bp.route('/mfa/disable', methods=['POST'])
@jwt_required()
def disable_mfa():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    data = request.get_json()
    if not user.check_password(data.get('password', '')):
        return jsonify({'error': 'Invalid password'}), 401
    user.mfa_enabled = False
    user.mfa_secret = None
    db.session.commit()
    return jsonify({'message': 'MFA disabled'}), 200


@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    data = request.get_json()
    if not user.check_password(data.get('current_password', '')):
        return jsonify({'error': 'Current password is incorrect'}), 401
    user.set_password(data['new_password'])
    db.session.commit()
    log_action(user.id, 'PASSWORD_CHANGED', 'user', str(user.id), user.username, request.remote_addr, request.headers.get('User-Agent'))
    return jsonify({'message': 'Password changed successfully'}), 200
