from flask import Blueprint, request, jsonify, session
from werkzeug.utils import secure_filename
import os
import uuid
from functools import wraps

upload_bp = Blueprint('upload', __name__)

def admin_required(f):
    """Decorator to require admin authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        admin_id = session.get('admin_id')
        if not admin_id:
            return jsonify({'error': 'Admin authentication required'}), 401
        
        from src.models.user import User
        admin = User.query.filter_by(id=admin_id, is_admin=True).first()
        if not admin:
            return jsonify({'error': 'Invalid admin credentials'}), 401
        
        return f(*args, **kwargs)
    return decorated_function

# Configuration
UPLOAD_FOLDER = 'src/static/uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def create_upload_folder():
    """Create upload folder if it doesn't exist"""
    if not os.path.exists(UPLOAD_FOLDER):
        os.makedirs(UPLOAD_FOLDER)

@upload_bp.route('/admin/upload-image', methods=['POST'])
@admin_required
def upload_image():
    """Upload image for software"""
    try:
        # Check if the post request has the file part
        if 'image' not in request.files:
            return jsonify({'success': False, 'error': 'No image file provided'}), 400
        
        file = request.files['image']
        
        # If user does not select file, browser also submits an empty part without filename
        if file.filename == '':
            return jsonify({'success': False, 'error': 'No image file selected'}), 400
        
        # Check file size
        if len(file.read()) > MAX_FILE_SIZE:
            return jsonify({'success': False, 'error': 'File size too large (max 5MB)'}), 400
        
        # Reset file pointer
        file.seek(0)
        
        if file and allowed_file(file.filename):
            # Create upload folder
            create_upload_folder()
            
            # Generate unique filename
            file_extension = file.filename.rsplit('.', 1)[1].lower()
            unique_filename = f"{uuid.uuid4().hex}.{file_extension}"
            
            # Save file
            file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
            file.save(file_path)
            
            # Return URL relative to static folder
            image_url = f"/uploads/{unique_filename}"
            
            return jsonify({
                'success': True,
                'image_url': image_url,
                'filename': unique_filename
            })
        else:
            return jsonify({'success': False, 'error': 'Invalid file type. Allowed: PNG, JPG, JPEG, GIF, WEBP'}), 400
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@upload_bp.route('/admin/delete-image', methods=['DELETE'])
@admin_required
def delete_image():
    """Delete uploaded image"""
    try:
        data = request.get_json()
        filename = data.get('filename')
        
        if not filename:
            return jsonify({'success': False, 'error': 'No filename provided'}), 400
        
        # Secure the filename
        filename = secure_filename(filename)
        file_path = os.path.join(UPLOAD_FOLDER, filename)
        
        # Check if file exists and delete it
        if os.path.exists(file_path):
            os.remove(file_path)
            return jsonify({'success': True, 'message': 'Image deleted successfully'})
        else:
            return jsonify({'success': False, 'error': 'Image not found'}), 404
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

