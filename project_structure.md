# Software Download Website - Project Structure

## Database Schema

### User Table
- **Purpose**: Store admin user accounts
- **Fields**:
  - `id`: Primary key
  - `username`: Unique username for login
  - `email`: Unique email address
  - `password_hash`: Hashed password for security
  - `is_admin`: Boolean flag for admin privileges
  - `created_date`: Account creation timestamp
  - `last_login`: Last login timestamp

### Category Table
- **Purpose**: Organize software into categories
- **Fields**:
  - `id`: Primary key
  - `name`: Category name (unique)
  - `description`: Category description
  - `created_date`: Creation timestamp
- **Relationships**: One-to-many with Software

### Software Table
- **Purpose**: Store software information and download links
- **Fields**:
  - `id`: Primary key
  - `name`: Software name
  - `description`: Software description
  - `version`: Software version
  - `file_size`: File size (e.g., "150 MB")
  - `download_url`: Cloud storage download link
  - `upload_date`: Upload timestamp
  - `last_updated`: Last update timestamp
  - `download_count`: Number of downloads
  - `status`: Active/inactive status
  - `category_id`: Foreign key to Category
  - `admin_user_id`: Foreign key to User (uploader)
- **Relationships**: 
  - Many-to-one with Category
  - Many-to-one with User (admin)
  - One-to-many with DownloadStats

### DownloadStats Table
- **Purpose**: Track download statistics
- **Fields**:
  - `id`: Primary key
  - `software_id`: Foreign key to Software
  - `download_date`: Download timestamp
  - `ip_address`: User IP address
  - `user_agent`: Browser user agent
- **Relationships**: Many-to-one with Software

## Project Structure

```
software-download-site/
├── venv/                    # Virtual environment
├── src/
│   ├── models/             # Database models
│   │   ├── user.py         # User model with admin functionality
│   │   └── software.py     # Software, Category, DownloadStats models
│   ├── routes/             # Flask blueprints/routes
│   │   ├── user.py         # User authentication routes
│   │   ├── software.py     # Software management routes
│   │   └── admin.py        # Admin panel routes
│   ├── static/             # Frontend files
│   │   ├── index.html      # Main page
│   │   ├── admin.html      # Admin panel
│   │   ├── css/           # Stylesheets
│   │   └── js/            # JavaScript files
│   ├── templates/          # Jinja2 templates (if needed)
│   ├── database/
│   │   └── app.db         # SQLite database
│   └── main.py            # Flask application entry point
└── requirements.txt        # Python dependencies
```

## API Endpoints Design

### Public Endpoints
- `GET /api/software` - Get all active software
- `GET /api/software/<id>` - Get specific software details
- `GET /api/categories` - Get all categories
- `POST /api/download/<id>` - Record download and redirect

### Admin Endpoints (Authentication Required)
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Admin logout
- `GET /api/admin/software` - Get all software (including inactive)
- `POST /api/admin/software` - Add new software
- `PUT /api/admin/software/<id>` - Update software
- `DELETE /api/admin/software/<id>` - Delete software
- `GET /api/admin/categories` - Get all categories
- `POST /api/admin/categories` - Add new category
- `PUT /api/admin/categories/<id>` - Update category
- `DELETE /api/admin/categories/<id>` - Delete category
- `GET /api/admin/stats` - Get download statistics

## Frontend Pages

### Main Page (index.html)
- Display all active software in a grid/list format
- Category filtering
- Search functionality
- One-click download buttons
- Responsive design for mobile and desktop

### Admin Panel (admin.html)
- Login form
- Software management interface
- Category management
- Upload new software form
- Statistics dashboard
- Responsive admin interface

## Cloud Storage Integration

The application will support multiple cloud storage providers:
- **MediaFire**: Direct download links
- **Google Drive**: Public sharing links
- **Dropbox**: Public sharing links
- **OneDrive**: Public sharing links

The `download_url` field in the Software model will store the direct download link from these services.

## Security Considerations

1. **Admin Authentication**: Password hashing using Werkzeug
2. **CSRF Protection**: Flask-WTF for form protection
3. **Input Validation**: Server-side validation for all inputs
4. **SQL Injection Prevention**: SQLAlchemy ORM usage
5. **XSS Prevention**: Proper template escaping

## Deployment Strategy

The Flask application will be deployed as a single full-stack application with:
- Static files served from the Flask static directory
- Database included in the deployment package
- Environment variables for configuration
- CORS enabled for API endpoints

