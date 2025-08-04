from flask import Blueprint, request, jsonify, session
from src.models.user import db, User
from src.models.software import Software, DownloadStats
from datetime import datetime
from functools import wraps

software_bp = Blueprint('software', __name__)

def admin_required(f):
    """Decorator to require admin authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        admin_id = session.get('admin_id')
        if not admin_id:
            return jsonify({'error': 'Admin authentication required'}), 401
        
        admin = User.query.filter_by(id=admin_id, is_admin=True).first()
        if not admin:
            return jsonify({'error': 'Invalid admin credentials'}), 401
        
        return f(*args, **kwargs)
    return decorated_function

# Public endpoints
@software_bp.route('/software', methods=['GET'])
def get_all_software():
    """Get all active software"""
    try:
        category_id = request.args.get('category_id', type=int)
        search = request.args.get('search', '')
        
        query = Software.query.filter_by(status='active')
        
        if category_id:
            query = query.filter_by(category_id=category_id)
        
        if search:
            query = query.filter(Software.name.contains(search))
        
        software_list = query.order_by(Software.upload_date.desc()).all()
        
        return jsonify({
            'success': True,
            'software': [software.to_dict() for software in software_list]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@software_bp.route('/software/<int:software_id>', methods=['GET'])
def get_software(software_id):
    """Get specific software details"""
    try:
        software = Software.query.filter_by(id=software_id, status='active').first()
        if not software:
            return jsonify({'success': False, 'error': 'Software not found'}), 404
        
        return jsonify({
            'success': True,
            'software': software.to_dict()
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@software_bp.route('/download/<int:software_id>', methods=['POST'])
def record_download(software_id):
    """Record download statistics and return download URL"""
    try:
        software = Software.query.filter_by(id=software_id, status='active').first()
        if not software:
            return jsonify({'success': False, 'error': 'Software not found'}), 404
        
        # Record download statistics
        download_stat = DownloadStats(
            software_id=software_id,
            ip_address=request.remote_addr,
            user_agent=request.headers.get('User-Agent', '')
        )
        
        # Increment download count
        software.download_count += 1
        
        db.session.add(download_stat)
        db.session.commit()
        
        # Handle transfer.it direct downloads
        if "transfer.it" in software.download_url:
            return jsonify({
                'success': True,
                'download_url': software.download_url,
                'software_name': software.name,
                'direct_download': True
            })
        
        # Construct direct download URL for Google Drive if applicable
        if "drive.google.com" in software.download_url and "/file/d/" in software.download_url:
            file_id = software.download_url.split("/file/d/")[1].split("/")[0]
            direct_download_url = f"https://drive.google.com/uc?export=download&id={file_id}"
            return jsonify({
                'success': True,
                'download_url': direct_download_url,
                'software_name': software.name,
                'direct_download': True
            })
        
        return jsonify({
            'success': True,
            'download_url': software.download_url,
            'software_name': software.name,
            'direct_download': False
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# Admin endpoints
@software_bp.route('/admin/software', methods=['GET'])
@admin_required
def admin_get_all_software():
    """Get all software (including inactive) for admin"""
    try:
        software_list = Software.query.order_by(Software.upload_date.desc()).all()
        return jsonify({
            'success': True,
            'software': [software.to_dict() for software in software_list]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@software_bp.route('/admin/software', methods=['POST'])
@admin_required
def admin_add_software():
    """Add new software"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'description', 'file_size', 'download_url']
        for field in required_fields:
            if field not in data or not data[field].strip():
                return jsonify({'success': False, 'error': f'Missing required field: {field}'}), 400
        
        # Validate transfer.it URL
        if not data['download_url'].startswith('https://transfer.it/'):
            return jsonify({'success': False, 'error': 'Download URL must be from transfer.it'}), 400

        # Get admin user ID from session
        admin_id = session.get('admin_id')
        
        software = Software(
            name=data['name'],
            description=data['description'],
            version=data.get('version', ''),
            file_size=data['file_size'],
            download_url=data["download_url"],
            image_url=data.get('image_url', ''),
            admin_user_id=admin_id,
            status=data.get('status', 'active')
        )
        
        db.session.add(software)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'software': software.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@software_bp.route('/admin/software/<int:software_id>', methods=['PUT'])
@admin_required
def admin_update_software(software_id):
    """Update software"""
    try:
        software = Software.query.get(software_id)
        if not software:
            return jsonify({'success': False, 'error': 'Software not found'}), 404
        
        data = request.get_json()
        
        # Validate transfer.it URL if provided
        if 'download_url' in data and data['download_url'] and not data['download_url'].startswith('https://transfer.it/'):
            return jsonify({'success': False, 'error': 'Download URL must be from transfer.it'}), 400
        
        # Update fields if provided
        if 'name' in data:
            software.name = data['name']
        if 'description' in data:
            software.description = data['description']
        if 'version' in data:
            software.version = data['version']
        if 'file_size' in data:
            software.file_size = data['file_size']
        if 'download_url' in data:
            software.download_url = data['download_url']
        if 'image_url' in data:
            software.image_url = data['image_url']
        if 'status' in data:
            software.status = data['status']
        
        software.last_updated = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'success': True,
            'software': software.to_dict()
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@software_bp.route('/admin/software/<int:software_id>', methods=['DELETE'])
@admin_required
def admin_delete_software(software_id):
    """Delete software"""
    try:
        software = Software.query.get(software_id)
        if not software:
            return jsonify({'success': False, 'error': 'Software not found'}), 404
        
        db.session.delete(software)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Software deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@software_bp.route('/admin/stats', methods=['GET'])
@admin_required
def admin_get_stats():
    """Get download statistics"""
    try:
        total_software = Software.query.count()
        active_software = Software.query.filter_by(status='active').count()
        total_downloads = db.session.query(db.func.sum(Software.download_count)).scalar() or 0

        # Recent downloads
        recent_downloads = DownloadStats.query.order_by(DownloadStats.download_date.desc()).limit(10).all()
        
        # Top downloaded software
        top_software = Software.query.order_by(Software.download_count.desc()).limit(5).all()
        
        return jsonify({
            'success': True,
            'stats': {
                'total_software': total_software,
                'active_software': active_software,
                'total_downloads': total_downloads,

                'recent_downloads': [stat.to_dict() for stat in recent_downloads],
                'top_software': [software.to_dict() for software in top_software]
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

