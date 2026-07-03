from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.share import ShareLink
from app.models.file import File
from app.services.storage_service import StorageService
from app.services.audit_service import log_action
import secrets
import bcrypt
import io
from datetime import datetime, timedelta

sharing_bp = Blueprint('sharing', __name__)
storage = StorageService()


@sharing_bp.route('/create', methods=['POST'])
@jwt_required()
def create_share_link():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    file_id = data.get('file_id')

    file = File.query.get(file_id)
    if not file or file.is_deleted:
        return jsonify({'error': 'File not found'}), 404
    if file.owner_id != user_id:
        return jsonify({'error': 'Access denied'}), 403

    token = secrets.token_urlsafe(32)
    expires_hours = data.get('expires_hours', 24)
    expires_at = datetime.utcnow() + timedelta(hours=expires_hours)

    password_hash = None
    if data.get('password'):
        password_hash = bcrypt.hashpw(
            data['password'].encode(), bcrypt.gensalt()
        ).decode()

    share = ShareLink(
        token=token,
        file_id=file_id,
        created_by=user_id,
        password_hash=password_hash,
        expires_at=expires_at,
        max_downloads=data.get('max_downloads'),
        is_active=True
    )
    db.session.add(share)
    db.session.commit()

    log_action(user_id, 'SHARE_CREATED', 'share', str(share.id),
               file.original_filename, request.remote_addr,
               request.headers.get('User-Agent'))

    share_url = f"/api/sharing/access/{token}"
    return jsonify({
        'message': 'Share link created',
        'token': token,
        'share_url': share_url,
        'expires_at': expires_at.isoformat()
    }), 201


@sharing_bp.route('/access/<token>', methods=['POST'])
def access_shared_file(token):
    share = ShareLink.query.filter_by(token=token, is_active=True).first()
    if not share:
        return jsonify({'error': 'Invalid or expired share link'}), 404

    if share.expires_at and datetime.utcnow() > share.expires_at:
        share.is_active = False
        db.session.commit()
        return jsonify({'error': 'Share link has expired'}), 410

    if share.max_downloads and share.download_count >= share.max_downloads:
        return jsonify({'error': 'Download limit reached'}), 410

    data = request.get_json() or {}
    if share.password_hash:
        password = data.get('password', '')
        if not bcrypt.checkpw(password.encode(), share.password_hash.encode()):
            return jsonify({'error': 'Invalid password'}), 401

    file = File.query.get(share.file_id)
    if not file:
        return jsonify({'error': 'File not found'}), 404

    file_data = storage.download_and_decrypt(file.minio_object_key)

    share.download_count += 1
    db.session.commit()

    log_action(None, 'SHARED_FILE_ACCESSED', 'share', str(share.id),
               file.original_filename, request.remote_addr,
               request.headers.get('User-Agent'))

    return send_file(
        io.BytesIO(file_data),
        mimetype=file.mime_type or 'application/octet-stream',
        as_attachment=True,
        download_name=file.original_filename
    )


@sharing_bp.route('/my-links', methods=['GET'])
@jwt_required()
def get_my_share_links():
    user_id = int(get_jwt_identity())
    shares = ShareLink.query.filter_by(created_by=user_id).order_by(
        ShareLink.created_at.desc()
    ).all()
    return jsonify({'shares': [s.to_dict() for s in shares]}), 200


@sharing_bp.route('/<int:share_id>/revoke', methods=['POST'])
@jwt_required()
def revoke_share(share_id):
    user_id = int(get_jwt_identity())
    share = ShareLink.query.get(share_id)
    if not share or share.created_by != user_id:
        return jsonify({'error': 'Not found or access denied'}), 404
    share.is_active = False
    db.session.commit()
    return jsonify({'message': 'Share link revoked'}), 200