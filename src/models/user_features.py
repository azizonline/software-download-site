from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from src.models.user import db

class UserFavorite(db.Model):
    """Model for user's favorite software"""
    __tablename__ = 'user_favorites'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    software_id = db.Column(db.Integer, db.ForeignKey('software.id'), nullable=False)
    created_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref='favorites')
    software = db.relationship('Software', backref='favorited_by')
    
    # Unique constraint to prevent duplicate favorites
    __table_args__ = (db.UniqueConstraint('user_id', 'software_id', name='unique_user_software_favorite'),)
    
    def __repr__(self):
        return f'<UserFavorite {self.user_id}:{self.software_id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'software_id': self.software_id,
            'created_date': self.created_date.isoformat() if self.created_date else None,
            'software': self.software.to_dict() if self.software else None
        }

class UserDownloadHistory(db.Model):
    """Model for user's download history"""
    __tablename__ = 'user_download_history'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    software_id = db.Column(db.Integer, db.ForeignKey('software.id'), nullable=False)
    download_date = db.Column(db.DateTime, default=datetime.utcnow)
    ip_address = db.Column(db.String(45))  # IPv6 can be up to 45 characters
    user_agent = db.Column(db.String(500))
    download_completed = db.Column(db.Boolean, default=True)
    
    # Relationships
    user = db.relationship('User', backref='download_history')
    software = db.relationship('Software', backref='downloaded_by_users')
    
    def __repr__(self):
        return f'<UserDownloadHistory {self.user_id}:{self.software_id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'software_id': self.software_id,
            'download_date': self.download_date.isoformat() if self.download_date else None,
            'ip_address': self.ip_address,
            'user_agent': self.user_agent,
            'download_completed': self.download_completed,
            'software': self.software.to_dict() if self.software else None
        }

class SoftwareReview(db.Model):
    """Model for software reviews and ratings"""
    __tablename__ = 'software_reviews'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    software_id = db.Column(db.Integer, db.ForeignKey('software.id'), nullable=False)
    rating = db.Column(db.Integer, nullable=False)  # 1-5 stars
    review_text = db.Column(db.Text)
    created_date = db.Column(db.DateTime, default=datetime.utcnow)
    updated_date = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_verified_download = db.Column(db.Boolean, default=False)  # True if user actually downloaded the software
    helpful_votes = db.Column(db.Integer, default=0)
    
    # Relationships
    user = db.relationship('User', backref='reviews')
    software = db.relationship('Software', backref='reviews')
    
    # Unique constraint to prevent multiple reviews from same user for same software
    __table_args__ = (db.UniqueConstraint('user_id', 'software_id', name='unique_user_software_review'),)
    
    def __repr__(self):
        return f'<SoftwareReview {self.user_id}:{self.software_id}:{self.rating}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'software_id': self.software_id,
            'rating': self.rating,
            'review_text': self.review_text,
            'created_date': self.created_date.isoformat() if self.created_date else None,
            'updated_date': self.updated_date.isoformat() if self.updated_date else None,
            'is_verified_download': self.is_verified_download,
            'helpful_votes': self.helpful_votes,
            'user': {
                'id': self.user.id,
                'username': self.user.username
            } if self.user else None
        }

class ReviewHelpfulness(db.Model):
    """Model for tracking review helpfulness votes"""
    __tablename__ = 'review_helpfulness'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    review_id = db.Column(db.Integer, db.ForeignKey('software_reviews.id'), nullable=False)
    is_helpful = db.Column(db.Boolean, nullable=False)  # True for helpful, False for not helpful
    created_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref='review_votes')
    review = db.relationship('SoftwareReview', backref='helpfulness_votes')
    
    # Unique constraint to prevent multiple votes from same user for same review
    __table_args__ = (db.UniqueConstraint('user_id', 'review_id', name='unique_user_review_vote'),)
    
    def __repr__(self):
        return f'<ReviewHelpfulness {self.user_id}:{self.review_id}:{self.is_helpful}>'

class SoftwareTag(db.Model):
    """Model for software tags"""
    __tablename__ = 'software_tags'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    description = db.Column(db.Text)
    created_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<SoftwareTag {self.name}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'created_date': self.created_date.isoformat() if self.created_date else None
        }

class SoftwareTagAssociation(db.Model):
    """Association table for software and tags (many-to-many)"""
    __tablename__ = 'software_tag_associations'
    
    id = db.Column(db.Integer, primary_key=True)
    software_id = db.Column(db.Integer, db.ForeignKey('software.id'), nullable=False)
    tag_id = db.Column(db.Integer, db.ForeignKey('software_tags.id'), nullable=False)
    created_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    software = db.relationship('Software', backref='tag_associations')
    tag = db.relationship('SoftwareTag', backref='software_associations')
    
    # Unique constraint to prevent duplicate tag assignments
    __table_args__ = (db.UniqueConstraint('software_id', 'tag_id', name='unique_software_tag'),)
    
    def __repr__(self):
        return f'<SoftwareTagAssociation {self.software_id}:{self.tag_id}>'

