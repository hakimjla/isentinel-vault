from app import create_app, db
from sqlalchemy import text

app = create_app()
with app.app_context():
    try:
        db.session.execute(text('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT FALSE'))
        db.session.execute(text('UPDATE users SET is_approved = TRUE WHERE is_admin = TRUE'))
        db.session.commit()
        print("is_approved column added")
        print("Admin users auto-approved")
    except Exception as e:
        db.session.rollback()
        print("Error:", e)
