from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.file import File, FileVersion
from app.models.user import User
from app.services.storage_service import StorageService
from app.services.audit_service import log_action
from app.services.anomaly_service import check_anomalies
import uuid
import io
from datetime import datetime

files_bp = Blueprint('files', __name__)
storage = StorageService()


@files_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_file():
    user_id = int(get_jwt_identity())
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    folder_path = request.form.get('folder_path', '/')
    folder_id = request.form.get('folder_id', None)
    if folder_id: folder_id = int(folder_id)
    file_uuid = str(uuid.uuid4())
    object_key = f"files/{user_id}/{file_uuid}/{file.filename}"

    file_data = file.read()
    file_size = len(file_data)

    encrypted_data, key_hint = storage.encrypt_and_upload(
        file_data, object_key, file.content_type
    )

    new_file = File(
        uuid=file_uuid,
        filename=f"{file_uuid}_{file.filename}",
        original_filename=file.filename,
        file_size=file_size,
        mime_type=file.content_type,
        minio_object_key=object_key,
        encryption_key_hint=key_hint,
        is_encrypted=True,
        owner_id=user_id,
        folder_path=folder_path,
        folder_id=folder_id
    )
    db.session.add(new_file)
    db.session.flush()

    version = FileVersion(
        file_id=new_file.id,
        version_number=1,
        minio_object_key=object_key,
        file_size=file_size,
        created_by=user_id
    )
    db.session.add(version)
    db.session.commit()

    log_action(user_id, 'FILE_UPLOAD', 'file', str(new_file.id),
               file.filename, request.remote_addr, request.headers.get('User-Agent'),
               details={'file_size': file_size, 'mime_type': file.content_type})

    return jsonify({'message': 'File uploaded successfully', 'file': new_file.to_dict()}), 201


@files_bp.route('/', methods=['GET'])
@jwt_required()
def list_files():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    folder_path = request.args.get('folder', '/')

    if user.is_admin:
        files = File.query.filter_by(is_deleted=False, folder_path=folder_path).all()
    else:
        files = File.query.filter_by(
            owner_id=user_id, is_deleted=False, folder_path=folder_path
        ).all()

    return jsonify({'files': [f.to_dict() for f in files]}), 200


@files_bp.route('/<int:file_id>/download', methods=['GET'])
@jwt_required()
def download_file(file_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    file = File.query.get(file_id)

    if not file or file.is_deleted:
        return jsonify({'error': 'File not found'}), 404
    if not user.is_admin and file.owner_id != user_id:
        return jsonify({'error': 'Access denied'}), 403

    file_data = storage.download_and_decrypt(file.minio_object_key)

    file.download_count += 1
    db.session.commit()

    log_action(user_id, 'FILE_DOWNLOAD', 'file', str(file.id),
               file.original_filename, request.remote_addr,
               request.headers.get('User-Agent'),
               details={'file_size': file.file_size})

    check_anomalies(user_id, 'FILE_DOWNLOAD', file_id, request.remote_addr)

    return send_file(
        io.BytesIO(file_data),
        mimetype=file.mime_type or 'application/octet-stream',
        as_attachment=True,
        download_name=file.original_filename
    )


@files_bp.route('/<int:file_id>', methods=['DELETE'])
@jwt_required()
def delete_file(file_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    file = File.query.get(file_id)

    if not file or file.is_deleted:
        return jsonify({'error': 'File not found'}), 404
    if not user.is_admin and file.owner_id != user_id:
        return jsonify({'error': 'Access denied'}), 403

    file.is_deleted = True
    db.session.commit()

    log_action(user_id, 'FILE_DELETE', 'file', str(file.id),
               file.original_filename, request.remote_addr,
               request.headers.get('User-Agent'))

    return jsonify({'message': 'File deleted successfully'}), 200


@files_bp.route('/<int:file_id>', methods=['GET'])
@jwt_required()
def get_file_info(file_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    file = File.query.get(file_id)

    if not file or file.is_deleted:
        return jsonify({'error': 'File not found'}), 404
    if not user.is_admin and file.owner_id != user_id:
        return jsonify({'error': 'Access denied'}), 403

    return jsonify({'file': file.to_dict()}), 200


@files_bp.route('/<int:file_id>/versions', methods=['GET'])
@jwt_required()
def get_file_versions(file_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    file = File.query.get(file_id)

    if not file:
        return jsonify({'error': 'File not found'}), 404
    if not user.is_admin and file.owner_id != user_id:
        return jsonify({'error': 'Access denied'}), 403

    versions = FileVersion.query.filter_by(file_id=file_id).order_by(
        FileVersion.version_number.desc()
    ).all()

    return jsonify({'versions': [
        {
            'version_number': v.version_number,
            'file_size': v.file_size,
            'created_at': v.created_at.isoformat()
        } for v in versions
    ]}), 200

@files_bp.route('/search', methods=['GET'])
@jwt_required()
def search_files():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    query_str = request.args.get('q', '').strip()
    mime_filter = request.args.get('mime', '')
    date_from = request.args.get('date_from', '')
    date_to = request.args.get('date_to', '')
    min_size = request.args.get('min_size', 0, type=int)
    max_size = request.args.get('max_size', 0, type=int)
    sort_by = request.args.get('sort', 'created_at')
    order = request.args.get('order', 'desc')

    from sqlalchemy import or_
    from datetime import datetime as dt

    q = File.query.filter_by(is_deleted=False)
    if not user.is_admin:
        q = q.filter_by(owner_id=user_id)
    if query_str:
        q = q.filter(or_(
            File.original_filename.ilike(f'%{query_str}%'),
            File.mime_type.ilike(f'%{query_str}%')
        ))
    if mime_filter:
        q = q.filter(File.mime_type.ilike(f'%{mime_filter}%'))
    if date_from:
        try:
            q = q.filter(File.created_at >= dt.fromisoformat(date_from))
        except: pass
    if date_to:
        try:
            q = q.filter(File.created_at <= dt.fromisoformat(date_to))
        except: pass
    if min_size:
        q = q.filter(File.file_size >= min_size)
    if max_size:
        q = q.filter(File.file_size <= max_size)

    sort_col = getattr(File, sort_by, File.created_at)
    if order == 'desc':
        q = q.order_by(sort_col.desc())
    else:
        q = q.order_by(sort_col.asc())

    files = q.limit(50).all()
    return jsonify({
        'files': [f.to_dict() for f in files],
        'total': len(files),
        'query': query_str
    }), 200
