from app import create_app, db
from sqlalchemy import text

app = create_app()
with app.app_context():
    try:
        # Create folders table first
        db.create_all()
        print("Tables synced")
        
        # Add folder_id column to files
        db.session.execute(text(
            'ALTER TABLE files ADD COLUMN IF NOT EXISTS folder_id INTEGER REFERENCES folders(id)'
        ))
        db.session.commit()
        print("folder_id column added")
        
        # Verify columns
        result = db.session.execute(text(
            "SELECT column_name FROM information_schema.columns WHERE table_name='files' ORDER BY column_name"
        ))
        print("Files columns:", [r[0] for r in result])
        
    except Exception as e:
        db.session.rollback()
        print(f"Error: {e}")
