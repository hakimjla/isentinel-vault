from minio import Minio
from minio.error import S3Error
from cryptography.fernet import Fernet
import os
import io


class StorageService:
    def __init__(self):
        self.client = Minio(
            os.environ.get('MINIO_ENDPOINT', 'localhost:9000'),
            access_key=os.environ.get('MINIO_ACCESS_KEY', 'minioadmin'),
            secret_key=os.environ.get('MINIO_SECRET_KEY', 'minioadmin123'),
            secure=False
        )
        self.bucket = os.environ.get('MINIO_BUCKET', 'sentinel-files')
        self._ensure_bucket()
        key = os.environ.get('ENCRYPTION_KEY')
        if key:
            if isinstance(key, str):
                key = key.encode()
        else:
            key = Fernet.generate_key()
        self._fernet = Fernet(key)

    def _ensure_bucket(self):
    try:
        if not self.client.bucket_exists(self.bucket):
            self.client.make_bucket(self.bucket)
    except Exception as e:
        print(f"Warning: Could not connect to MinIO: {e}")

    def encrypt_and_upload(self, file_data: bytes, object_key: str, content_type: str):
        encrypted = self._fernet.encrypt(file_data)
        self.client.put_object(
            self.bucket, object_key,
            io.BytesIO(encrypted), length=len(encrypted),
            content_type='application/octet-stream'
        )
        return encrypted, 'fernet-v1'

    def download_and_decrypt(self, object_key: str) -> bytes:
        response = self.client.get_object(self.bucket, object_key)
        encrypted_data = response.read()
        return self._fernet.decrypt(encrypted_data)

    def delete_object(self, object_key: str):
        try:
            self.client.remove_object(self.bucket, object_key)
        except S3Error:
            pass
