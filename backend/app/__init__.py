from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_migrate import Migrate
import os

db = SQLAlchemy()
jwt = JWTManager()
migrate = Migrate()

def create_app():
    app = Flask(__name__)

    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get(
        'DATABASE_URL', 'postgresql://sentinel_user:sentinel_pass@localhost:5432/sentinel_vault'
    )
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'dev-secret-key')
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = 3600
    app.config['MAX_CONTENT_LENGTH'] = 500 * 1024 * 1024

    db.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    from app.api.auth import auth_bp
    from app.api.file import files_bp
    from app.api.users import users_bp
    from app.api.monitoring import monitoring_bp
    from app.api.sharing import sharing_bp
    from app.api.admin import admin_bp
    from app.api.folders import folders_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(files_bp, url_prefix='/api/files')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(monitoring_bp, url_prefix='/api/monitoring')
    app.register_blueprint(sharing_bp, url_prefix='/api/sharing')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(folders_bp, url_prefix='/api/folders')

    return app
