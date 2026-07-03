from app import db
from datetime import datetime


class File(db.Model):
    __tablename__ = 'files'

    id = db.Column(db.Integer, primary_key=True)
    uuid = db.Column(db.String(36), unique=True, nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    file_size = db.Column(db.BigInteger)
    mime_type = db.Column(db.String(100))
    minio_object_key = db.Column(db.String(500))
    encryption_key_hint = db.Column(db.String(255))
    is_encrypted = db.Column(db.Boolean, default=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    folder_id = db.Column(db.Integer, db.ForeignKey('folders.id'), nullable=True)
    folder_path = db.Column(db.String(500), default='/')
    is_deleted = db.Column(db.Boolean, default=False)
    download_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    owner = db.relationship('User', back_populates='files')
    versions = db.relationship('FileVersion', back_populates='file')
    share_links = db.relationship('ShareLink', back_populates='file')

    def to_dict(self):
        return {
            'id': self.id,
            'uuid': self.uuid,
            'filename': self.original_filename,
            'file_size': self.file_size,
            'mime_type': self.mime_type,
            'is_encrypted': self.is_encrypted,
            'folder_path': self.folder_path,
            'folder_id': self.folder_id,
            'download_count': self.download_count,
            'owner': self.owner.username if self.owner else None,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }


class FileVersion(db.Model):
    __tablename__ = 'file_versions'

    id = db.Column(db.Integer, primary_key=True)
    file_id = db.Column(db.Integer, db.ForeignKey('files.id'), nullable=False)
    version_number = db.Column(db.Integer, nullable=False)
    minio_object_key = db.Column(db.String(500))
    file_size = db.Column(db.BigInteger)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    file = db.relationship('File', back_populates='versions')


class Folder(db.Model):
    __tablename__ = 'folders'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    path = db.Column(db.String(500), nullable=False, default='/')
    parent_id = db.Column(db.Integer, db.ForeignKey('folders.id'), nullable=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    color = db.Column(db.String(20), default='blue')
    is_deleted = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    children = db.relationship('Folder', backref=db.backref('parent', remote_side=[id]))
    files = db.relationship('File', foreign_keys='File.folder_id', backref='folder')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'path': self.path,
            'parent_id': self.parent_id,
            'owner_id': self.owner_id,
            'color': self.color,
            'created_at': self.created_at.isoformat()
        }
