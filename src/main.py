import os
import sys
from datetime import datetime, timedelta
# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, send_from_directory, make_response, request
from flask_cors import CORS
from src.models.user import db, User
from src.models.software import Software, DownloadStats
from src.models.user_features import UserFavorite, UserDownloadHistory, SoftwareReview, ReviewHelpfulness, SoftwareTag, SoftwareTagAssociation
from src.routes.user import user_bp
from src.routes.software import software_bp
from src.routes.auth import auth_bp
from src.routes.user_features import user_features_bp
from src.routes.public_auth import public_auth_bp
from src.routes.upload import upload_bp

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), 'static'))
app.config['SECRET_KEY'] = 'asdf#FGSgvasgf$5$WGT'

# Enable CORS for all routes
CORS(app)

# Register blueprints
app.register_blueprint(user_bp, url_prefix='/api')
app.register_blueprint(software_bp, url_prefix='/api')
app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(user_features_bp, url_prefix='/api/user')
app.register_blueprint(public_auth_bp, url_prefix='/api/public')
app.register_blueprint(upload_bp, url_prefix='/api')

# Database configuration
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(os.path.dirname(__file__), 'software_hub.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db.init_app(app)

# Create tables and sample data
with app.app_context():
    db.create_all()
    
    # Create sample admin user if none exists
    if not db.session.query(db.exists().where(User.is_admin == True)).scalar():
        admin = User(
            username='admin',
            email='admin@example.com',
            is_admin=True
        )
        admin.set_password('admin123')
        db.session.add(admin)
        db.session.commit()
        print("Sample admin user created: username=admin, password=admin123")

def add_cache_headers(response, cache_timeout=3600):
    """Add caching headers to response"""
    if cache_timeout > 0:
        response.headers['Cache-Control'] = f'public, max-age={cache_timeout}'
        response.headers['Expires'] = (datetime.utcnow() + timedelta(seconds=cache_timeout)).strftime('%a, %d %b %Y %H:%M:%S GMT')
    else:
        response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
    return response

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    static_folder_path = app.static_folder
    if static_folder_path is None:
        return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        response = make_response(send_from_directory(static_folder_path, path))
        
        # Add caching headers based on file type
        if path.endswith(('.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg')):
            # Cache static assets for 1 hour
            response = add_cache_headers(response, 3600)
        elif path.endswith('.html'):
            # Don't cache HTML files
            response = add_cache_headers(response, 0)
        
        return response
    else:
        index_path = os.path.join(static_folder_path, 'index.html')
        if os.path.exists(index_path):
            response = make_response(send_from_directory(static_folder_path, 'index.html'))
            # Don't cache the main page
            response = add_cache_headers(response, 0)
            return response
        else:
            return "index.html not found", 404

@app.errorhandler(404)
def not_found(error):
    """Custom 404 error handler"""
    return make_response({'error': 'Resource not found'}, 404)

@app.errorhandler(500)
def internal_error(error):
    """Custom 500 error handler"""
    return make_response({'error': 'Internal server error'}, 500)

@app.before_request
def before_request():
    """Add security headers to all responses"""
    pass

@app.after_request
def after_request(response):
    """Add security and performance headers"""
    # Security headers
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['X-XSS-Protection'] = '1; mode=block'
    
    # Performance headers
    if request.endpoint and 'static' in request.endpoint:
        response.headers['Vary'] = 'Accept-Encoding'
    
    return response


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
