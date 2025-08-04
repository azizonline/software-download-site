from flask import Blueprint, request, jsonify, session
from src.models.user import db, User
from src.models.user_features import UserFavorite, UserDownloadHistory, SoftwareReview, ReviewHelpfulness, SoftwareTag, SoftwareTagAssociation
from src.models.software import Software
from datetime import datetime
from sqlalchemy import func, desc

user_features_bp = Blueprint('user_features', __name__)

def require_login():
    """Helper function to check if user is logged in"""
    if 'user_id' not in session:
        return jsonify({'error': 'Authentication required'}), 401
    return None

@user_features_bp.route('/favorites', methods=['GET'])
def get_user_favorites():
    """Get user's favorite software"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    user_id = session['user_id']
    favorites = UserFavorite.query.filter_by(user_id=user_id).order_by(desc(UserFavorite.created_date)).all()
    
    return jsonify({
        'favorites': [fav.to_dict() for fav in favorites]
    })

@user_features_bp.route('/favorites', methods=['POST'])
def add_favorite():
    """Add software to user's favorites"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    data = request.get_json()
    software_id = data.get('software_id')
    
    if not software_id:
        return jsonify({'error': 'Software ID is required'}), 400
    
    # Check if software exists
    software = Software.query.get(software_id)
    if not software:
        return jsonify({'error': 'Software not found'}), 404
    
    user_id = session['user_id']
    
    # Check if already favorited
    existing = UserFavorite.query.filter_by(user_id=user_id, software_id=software_id).first()
    if existing:
        return jsonify({'error': 'Software already in favorites'}), 400
    
    # Add to favorites
    favorite = UserFavorite(user_id=user_id, software_id=software_id)
    db.session.add(favorite)
    db.session.commit()
    
    return jsonify({
        'message': 'Added to favorites',
        'favorite': favorite.to_dict()
    })

@user_features_bp.route('/favorites/<int:software_id>', methods=['DELETE'])
def remove_favorite(software_id):
    """Remove software from user's favorites"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    user_id = session['user_id']
    favorite = UserFavorite.query.filter_by(user_id=user_id, software_id=software_id).first()
    
    if not favorite:
        return jsonify({'error': 'Favorite not found'}), 404
    
    db.session.delete(favorite)
    db.session.commit()
    
    return jsonify({'message': 'Removed from favorites'})

@user_features_bp.route('/download-history', methods=['GET'])
def get_download_history():
    """Get user's download history"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    user_id = session['user_id']
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    history = UserDownloadHistory.query.filter_by(user_id=user_id)\
        .order_by(desc(UserDownloadHistory.download_date))\
        .paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'downloads': [download.to_dict() for download in history.items],
        'total': history.total,
        'pages': history.pages,
        'current_page': page
    })

@user_features_bp.route('/download-history', methods=['POST'])
def record_download():
    """Record a download in user's history"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    data = request.get_json()
    software_id = data.get('software_id')
    
    if not software_id:
        return jsonify({'error': 'Software ID is required'}), 400
    
    # Check if software exists
    software = Software.query.get(software_id)
    if not software:
        return jsonify({'error': 'Software not found'}), 404
    
    user_id = session['user_id']
    
    # Record download
    download = UserDownloadHistory(
        user_id=user_id,
        software_id=software_id,
        ip_address=request.remote_addr,
        user_agent=request.headers.get('User-Agent', '')
    )
    db.session.add(download)
    
    # Update software download count
    software.download_count = (software.download_count or 0) + 1
    
    db.session.commit()
    
    return jsonify({
        'message': 'Download recorded',
        'download': download.to_dict()
    })

@user_features_bp.route('/reviews', methods=['GET'])
def get_software_reviews():
    """Get reviews for a specific software"""
    software_id = request.args.get('software_id', type=int)
    if not software_id:
        return jsonify({'error': 'Software ID is required'}), 400
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    
    reviews = SoftwareReview.query.filter_by(software_id=software_id)\
        .order_by(desc(SoftwareReview.created_date))\
        .paginate(page=page, per_page=per_page, error_out=False)
    
    # Calculate average rating
    avg_rating = db.session.query(func.avg(SoftwareReview.rating))\
        .filter_by(software_id=software_id).scalar()
    
    review_count = SoftwareReview.query.filter_by(software_id=software_id).count()
    
    return jsonify({
        'reviews': [review.to_dict() for review in reviews.items],
        'total': reviews.total,
        'pages': reviews.pages,
        'current_page': page,
        'average_rating': float(avg_rating) if avg_rating else 0,
        'review_count': review_count
    })

@user_features_bp.route('/reviews', methods=['POST'])
def add_review():
    """Add a review for software"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    data = request.get_json()
    software_id = data.get('software_id')
    rating = data.get('rating')
    review_text = data.get('review_text', '')
    
    if not software_id or not rating:
        return jsonify({'error': 'Software ID and rating are required'}), 400
    
    if not (1 <= rating <= 5):
        return jsonify({'error': 'Rating must be between 1 and 5'}), 400
    
    # Check if software exists
    software = Software.query.get(software_id)
    if not software:
        return jsonify({'error': 'Software not found'}), 404
    
    user_id = session['user_id']
    
    # Check if user already reviewed this software
    existing = SoftwareReview.query.filter_by(user_id=user_id, software_id=software_id).first()
    if existing:
        return jsonify({'error': 'You have already reviewed this software'}), 400
    
    # Check if user has downloaded this software (for verified review)
    has_downloaded = UserDownloadHistory.query.filter_by(user_id=user_id, software_id=software_id).first()
    
    # Add review
    review = SoftwareReview(
        user_id=user_id,
        software_id=software_id,
        rating=rating,
        review_text=review_text,
        is_verified_download=bool(has_downloaded)
    )
    db.session.add(review)
    db.session.commit()
    
    return jsonify({
        'message': 'Review added successfully',
        'review': review.to_dict()
    })

@user_features_bp.route('/reviews/<int:review_id>', methods=['PUT'])
def update_review(review_id):
    """Update a review"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    user_id = session['user_id']
    review = SoftwareReview.query.filter_by(id=review_id, user_id=user_id).first()
    
    if not review:
        return jsonify({'error': 'Review not found'}), 404
    
    data = request.get_json()
    rating = data.get('rating')
    review_text = data.get('review_text')
    
    if rating and (1 <= rating <= 5):
        review.rating = rating
    
    if review_text is not None:
        review.review_text = review_text
    
    review.updated_date = datetime.utcnow()
    db.session.commit()
    
    return jsonify({
        'message': 'Review updated successfully',
        'review': review.to_dict()
    })

@user_features_bp.route('/reviews/<int:review_id>/helpful', methods=['POST'])
def vote_review_helpful(review_id):
    """Vote on review helpfulness"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    data = request.get_json()
    is_helpful = data.get('is_helpful')
    
    if is_helpful is None:
        return jsonify({'error': 'is_helpful field is required'}), 400
    
    user_id = session['user_id']
    
    # Check if review exists
    review = SoftwareReview.query.get(review_id)
    if not review:
        return jsonify({'error': 'Review not found'}), 404
    
    # Check if user already voted on this review
    existing_vote = ReviewHelpfulness.query.filter_by(user_id=user_id, review_id=review_id).first()
    
    if existing_vote:
        # Update existing vote
        old_helpful = existing_vote.is_helpful
        existing_vote.is_helpful = is_helpful
        
        # Update review helpful count
        if old_helpful and not is_helpful:
            review.helpful_votes = max(0, review.helpful_votes - 1)
        elif not old_helpful and is_helpful:
            review.helpful_votes += 1
    else:
        # Add new vote
        vote = ReviewHelpfulness(user_id=user_id, review_id=review_id, is_helpful=is_helpful)
        db.session.add(vote)
        
        # Update review helpful count
        if is_helpful:
            review.helpful_votes += 1
    
    db.session.commit()
    
    return jsonify({
        'message': 'Vote recorded',
        'helpful_votes': review.helpful_votes
    })

@user_features_bp.route('/search', methods=['GET'])
def advanced_search():
    """Advanced search with filtering"""
    query = request.args.get('q', '')
    tags = request.args.getlist('tags')
    min_rating = request.args.get('min_rating', type=float)
    sort_by = request.args.get('sort_by', 'name')  # name, downloads, rating, date
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    # Base query
    software_query = Software.query.filter_by(status='active')
    
    # Text search
    if query:
        software_query = software_query.filter(
            Software.name.contains(query) | 
            Software.description.contains(query)
        )
    
    # Tag filtering
    if tags:
        software_query = software_query.join(SoftwareTagAssociation)\
            .join(SoftwareTag)\
            .filter(SoftwareTag.name.in_(tags))
    
    # Rating filtering
    if min_rating:
        # Subquery for average ratings
        avg_ratings = db.session.query(
            SoftwareReview.software_id,
            func.avg(SoftwareReview.rating).label('avg_rating')
        ).group_by(SoftwareReview.software_id).subquery()
        
        software_query = software_query.join(avg_ratings, Software.id == avg_ratings.c.software_id)\
            .filter(avg_ratings.c.avg_rating >= min_rating)
    
    # Sorting
    if sort_by == 'downloads':
        software_query = software_query.order_by(desc(Software.download_count))
    elif sort_by == 'date':
        software_query = software_query.order_by(desc(Software.upload_date))
    elif sort_by == 'rating':
        # Sort by average rating
        avg_ratings = db.session.query(
            SoftwareReview.software_id,
            func.avg(SoftwareReview.rating).label('avg_rating')
        ).group_by(SoftwareReview.software_id).subquery()
        
        software_query = software_query.outerjoin(avg_ratings, Software.id == avg_ratings.c.software_id)\
            .order_by(desc(avg_ratings.c.avg_rating))
    else:
        software_query = software_query.order_by(Software.name)
    
    # Pagination
    results = software_query.paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'software': [software.to_dict() for software in results.items],
        'total': results.total,
        'pages': results.pages,
        'current_page': page
    })

@user_features_bp.route('/tags', methods=['GET'])
def get_tags():
    """Get all available tags"""
    tags = SoftwareTag.query.order_by(SoftwareTag.name).all()
    return jsonify({
        'tags': [tag.to_dict() for tag in tags]
    })

@user_features_bp.route('/user/profile', methods=['GET'])
def get_user_profile():
    """Get user profile information"""
    auth_check = require_login()
    if auth_check:
        return auth_check
    
    user_id = session['user_id']
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # Get user statistics
    download_count = UserDownloadHistory.query.filter_by(user_id=user_id).count()
    review_count = SoftwareReview.query.filter_by(user_id=user_id).count()
    favorite_count = UserFavorite.query.filter_by(user_id=user_id).count()
    
    profile = user.to_dict()
    profile.update({
        'statistics': {
            'downloads': download_count,
            'reviews': review_count,
            'favorites': favorite_count
        }
    })
    
    return jsonify({'profile': profile})

