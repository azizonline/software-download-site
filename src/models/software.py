from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from src.models.user import db


class Software(db.Model):
    __tablename__ = 'software'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    version = db.Column(db.String(50))
    file_size = db.Column(db.String(20))  # e.g., "150 MB"
    download_url = db.Column(db.String(500), nullable=False)  # Transfer.it link
    image_url = db.Column(db.String(500))  # Software image URL
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    last_updated = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    download_count = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default='active')  # active, inactive
    
    admin_user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    
    # Relationships
    download_stats = db.relationship('DownloadStats', backref='software', lazy=True, cascade='all, delete-orphan')
    admin_user = db.relationship('User', backref='uploaded_software')
    
    def __repr__(self):
        return f'<Software {self.name} v{self.version}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'version': self.version,
            'file_size': self.file_size,
            'download_url': self.download_url,
            'image_url': self.image_url,
            'upload_date': self.upload_date.isoformat() if self.upload_date else None,
            'last_updated': self.last_updated.isoformat() if self.last_updated else None,
            'download_count': self.download_count,
            'status': self.status,
            'admin_user_id': self.admin_user_id,
            'admin_username': self.admin_user.username if self.admin_user else None
        }

class DownloadStats(db.Model):
    __tablename__ = 'download_stats'
    
    id = db.Column(db.Integer, primary_key=True)
    software_id = db.Column(db.Integer, db.ForeignKey('software.id'), nullable=False)
    download_date = db.Column(db.DateTime, default=datetime.utcnow)
    ip_address = db.Column(db.String(45))  # IPv6 can be up to 45 characters
    user_agent = db.Column(db.String(500))
    
    def __repr__(self):
        return f'<DownloadStats {self.software_id} at {self.download_date}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'software_id': self.software_id,
            'download_date': self.download_date.isoformat() if self.download_date else None,
            'ip_address': self.ip_address,
            'user_agent': self.user_agent
        }

