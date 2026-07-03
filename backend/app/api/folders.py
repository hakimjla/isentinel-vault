from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.file import Folder, File
from app.models.user import User

folders_bp = Blueprint('folders', __name__)


@folders_bp.route('/', methods=['GET'])
@jwt_required()
def list_folders():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    parent_id = request.args.get('parent_id', None, type=int)

    if user.is_admin:
        folders = Folder.query.filter_by(is_deleted=False, parent_id=parent_id).all()
    else:
        folders = Folder.query.filter_by(
            owner_id=user_id, is_deleted=False, parent_id=parent_id
        ).all()

    return jsonify({'folders': [f.to_dict() for f in folders]}), 200


@folders_bp.route('/', methods=['POST'])
@jwt_required()
def create_folder():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    name = data.get('name', '').strip()

    if not name:
        return jsonify({'error': 'Folder name is required'}), 400

    parent_id = data.get('parent_id', None)
    color = data.get('color', 'blue')

    # Build path
    if parent_id:
        parent = Folder.query.get(parent_id)
        if not parent:
            return jsonify({'error': 'Parent folder not found'}), 404
        path = f"{parent.path}/{name}".replace('//', '/')
    else:
        path = f"/{name}"

    # Check duplicate
    existing = Folder.query.filter_by(
        owner_id=user_id, parent_id=parent_id,
        name=name, is_deleted=False
    ).first()
    if existing:
        return jsonify({'error': 'Folder already exists'}), 409

    folder = Folder(
        name=name, path=path,
        parent_id=parent_id,
        owner_id=user_id,
        color=color
    )
    db.session.add(folder)
    db.session.commit()
    return jsonify({'message': 'Folder created', 'folder': folder.to_dict()}), 201


@folders_bp.route('/<int:folder_id>', methods=['DELETE'])
@jwt_required()
def delete_folder(folder_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    folder = Folder.query.get(folder_id)

    if not folder or folder.is_deleted:
        return jsonify({'error': 'Folder not found'}), 404
    if not user.is_admin and folder.owner_id != user_id:
        return jsonify({'error': 'Access denied'}), 403

    # Soft delete all files in folder
    File.query.filter_by(folder_id=folder_id).update({'is_deleted': True})

    # Soft delete subfolders recursively
    def delete_children(fid):
        children = Folder.query.filter_by(parent_id=fid, is_deleted=False).all()
        for child in children:
            File.query.filter_by(folder_id=child.id).update({'is_deleted': True})
            delete_children(child.id)
            child.is_deleted = True

    delete_children(folder_id)
    folder.is_deleted = True
    db.session.commit()
    return jsonify({'message': 'Folder deleted'}), 200


@folders_bp.route('/<int:folder_id>', methods=['PUT'])
@jwt_required()
def rename_folder(folder_id):
    user_id = int(get_jwt_identity())
    folder = Folder.query.get(folder_id)

    if not folder or folder.is_deleted:
        return jsonify({'error': 'Folder not found'}), 404
    if folder.owner_id != user_id:
        return jsonify({'error': 'Access denied'}), 403

    data = request.get_json()
    if data.get('name'):
        folder.name = data['name'].strip()
    if data.get('color'):
        folder.color = data['color']
    db.session.commit()
    return jsonify({'message': 'Folder updated', 'folder': folder.to_dict()}), 200


@folders_bp.route('/breadcrumb/<int:folder_id>', methods=['GET'])
@jwt_required()
def get_breadcrumb(folder_id):
    breadcrumb = []
    folder = Folder.query.get(folder_id)
    while folder:
        breadcrumb.insert(0, {'id': folder.id, 'name': folder.name})
        folder = Folder.query.get(folder.parent_id) if folder.parent_id else None
    return jsonify({'breadcrumb': breadcrumb}), 200
