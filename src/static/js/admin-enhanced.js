let currentAdmin = null;
let allSoftware = [];
let currentEditingSoftware = null;
let uploadedImageFile = null;

// DOM elements
const loginScreen = document.getElementById('loginScreen');
const adminDashboard = document.getElementById('adminDashboard');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const adminUsername = document.getElementById('adminUsername');
const pageTitle = document.getElementById('pageTitle');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    setupEventListeners();
    setupImageUpload();
});

// Setup event listeners
function setupEventListeners() {
    // Login form
    loginForm.addEventListener('submit', handleLogin);
    
    // Logout button
    logoutBtn.addEventListener('click', handleLogout);
    
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', handleNavigation);
    });
    
    // Modal close buttons
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
            resetSoftwareForm();
        });
    });
    
    // Add buttons
    document.getElementById('addSoftwareBtn').addEventListener('click', showAddSoftwareModal);
    
    // Software form
    document.getElementById('softwareForm').addEventListener('submit', handleSoftwareSubmit);
    
    // Close modals on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.style.display = 'none';
                resetSoftwareForm();
            }
        });
    });
}

// Setup image upload functionality
function setupImageUpload() {
    const imageInput = document.getElementById('softwareImage');
    const imagePreview = document.getElementById('imagePreview');
    const uploadContainer = document.querySelector('.image-upload-container');
    
    // File input change
    imageInput.addEventListener('change', handleImageSelect);
    
    // Drag and drop
    uploadContainer.addEventListener('dragover', handleDragOver);
    uploadContainer.addEventListener('dragleave', handleDragLeave);
    uploadContainer.addEventListener('drop', handleImageDrop);
    
    // Click to upload
    imagePreview.addEventListener('click', () => {
        if (!imagePreview.querySelector('img')) {
            imageInput.click();
        }
    });
}

// Handle image selection
function handleImageSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processImageFile(file);
    }
}

// Handle drag over
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

// Handle drag leave
function handleDragLeave(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
}

// Handle image drop
function handleImageDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('image/')) {
        processImageFile(files[0]);
    }
}

// Process image file
function processImageFile(file) {
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        showMessage('Image file size must be less than 5MB', 'error');
        return;
    }
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
        showMessage('Please select a valid image file', 'error');
        return;
    }
    
    uploadedImageFile = file;
    
    // Show preview
    const reader = new FileReader();
    reader.onload = function(e) {
        showImagePreview(e.target.result);
    };
    reader.readAsDataURL(file);
}

// Show image preview
function showImagePreview(imageSrc) {
    const imagePreview = document.getElementById('imagePreview');
    imagePreview.innerHTML = `
        <img src="${imageSrc}" alt="Preview">
        <button type="button" class="image-remove-btn" onclick="removeImage()">
            <i class="fas fa-times"></i>
        </button>
    `;
}

// Remove image
function removeImage() {
    uploadedImageFile = null;
    const imagePreview = document.getElementById('imagePreview');
    imagePreview.innerHTML = `
        <div class="image-placeholder">
            <i class="fas fa-image"></i>
            <span>Click to upload image or drag & drop</span>
        </div>
    `;
    document.getElementById('softwareImage').value = '';
    document.getElementById('imageUrl').value = '';
}

// Upload image to server
async function uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    
    try {
        const response = await fetch('/api/admin/upload-image', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            return data.image_url;
        } else {
            throw new Error(data.error || 'Image upload failed');
        }
    } catch (error) {
        console.error('Image upload error:', error);
        throw error;
    }
}

// Check authentication status
async function checkAuthStatus() {
    try {
        const response = await fetch('/api/auth/check');
        const data = await response.json();
        
        if (data.success && data.authenticated) {
            currentAdmin = data.admin;
            showDashboard();
        } else {
            showLogin();
        }
    } catch (error) {
        console.error('Auth check error:', error);
        showLogin();
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const formData = new FormData(loginForm);
    const loginData = {
        username: formData.get('username'),
        password: formData.get('password')
    };
    
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
        
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentAdmin = data.admin;
            showDashboard();
        } else {
            showMessage(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showMessage('Login failed. Please try again.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// Handle logout
async function handleLogout() {
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
        currentAdmin = null;
        showLogin();
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// Show login screen
function showLogin() {
    loginScreen.style.display = 'flex';
    adminDashboard.style.display = 'none';
    loginForm.reset();
}

// Show dashboard
function showDashboard() {
    loginScreen.style.display = 'none';
    adminDashboard.style.display = 'flex';
    
    if (currentAdmin) {
        adminUsername.textContent = currentAdmin.username;
    }
    
    // Load dashboard by default
    showSection('dashboard');
    loadDashboardData();
}

// Handle navigation
function handleNavigation(e) {
    e.preventDefault();
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    e.currentTarget.classList.add('active');
    
    // Show corresponding section
    const section = e.currentTarget.getAttribute('data-section');
    showSection(section);
}

// Show section
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show target section
    const targetSection = document.getElementById(sectionName + 'Section');
    if (targetSection) {
        targetSection.style.display = 'block';
    }
    
    // Update page title
    const titles = {
        'dashboard': 'Dashboard',
        'software': 'Manage Software',
        'stats': 'Statistics'
    };
    pageTitle.textContent = titles[sectionName] || 'Admin Panel';
    
    // Load section data
    switch (sectionName) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'software':
            loadSoftwareData();
            break;
        case 'stats':
            loadStatsData();
            break;
    }
}

// Load dashboard data
async function loadDashboardData() {
    try {
        const response = await fetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
            const stats = data.stats;
            
            // Update stat cards
            document.getElementById('totalSoftware').textContent = stats.total_software;
            document.getElementById('activeSoftware').textContent = stats.active_software;
            document.getElementById('totalDownloads').textContent = stats.total_downloads;
            document.getElementById('totalCategories').textContent = '0'; // No categories now
            
            // Load recent downloads and top software
            loadRecentDownloads(stats.recent_downloads);
            loadTopSoftware(stats.top_software);
        }
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Load recent downloads
function loadRecentDownloads(downloads) {
    const container = document.getElementById('recentDownloads');
    
    if (!downloads || downloads.length === 0) {
        container.innerHTML = '<p>No recent downloads</p>';
        return;
    }
    
    container.innerHTML = downloads.map(download => `
        <div class="recent-item">
            <div class="recent-info">
                <strong>Software ID: ${download.software_id}</strong>
                <small>${new Date(download.download_date).toLocaleString()}</small>
            </div>
        </div>
    `).join('');
}

// Load top software
function loadTopSoftware(software) {
    const container = document.getElementById('topSoftware');
    
    if (!software || software.length === 0) {
        container.innerHTML = '<p>No software data</p>';
        return;
    }
    
    container.innerHTML = software.map(item => `
        <div class="top-item">
            <div class="top-info">
                <strong>${item.name}</strong>
                <small>${item.download_count} downloads</small>
            </div>
        </div>
    `).join('');
}

// Load software data
async function loadSoftwareData() {
    try {
        const response = await fetch('/api/admin/software');
        const data = await response.json();
        
        if (data.success) {
            allSoftware = data.software;
            renderSoftwareTable();
        }
    } catch (error) {
        console.error('Error loading software data:', error);
    }
}

// Render software table
function renderSoftwareTable() {
    const tbody = document.querySelector('#softwareTable tbody');
    
    if (allSoftware.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No software found</td></tr>';
        return;
    }
    
    tbody.innerHTML = allSoftware.map(software => `
        <tr>
            <td class="software-image-cell">
                ${software.image_url ? 
                    `<img src="${software.image_url}" alt="${software.name}">` : 
                    '<div class="no-image">No Image</div>'
                }
            </td>
            <td>
                <strong>${software.name}</strong>
                <br><small>${software.description ? software.description.substring(0, 50) + '...' : 'No description'}</small>
            </td>
            <td>${software.version || 'N/A'}</td>
            <td>${software.file_size || 'N/A'}</td>
            <td>${software.download_count}</td>
            <td>
                <span class="status-badge ${software.status}">
                    ${software.status.charAt(0).toUpperCase() + software.status.slice(1)}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-primary" onclick="editSoftware(${software.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteSoftware(${software.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Show add software modal
function showAddSoftwareModal() {
    currentEditingSoftware = null;
    resetSoftwareForm();
    document.getElementById('softwareModalTitle').textContent = 'Add Software';
    document.getElementById('softwareModal').style.display = 'flex';
}

// Edit software
function editSoftware(softwareId) {
    const software = allSoftware.find(s => s.id === softwareId);
    if (!software) return;
    
    currentEditingSoftware = software;
    
    // Fill form with software data
    document.getElementById('softwareName').value = software.name || '';
    document.getElementById('softwareVersion').value = software.version || '';
    document.getElementById('softwareDescription').value = software.description || '';
    document.getElementById('softwareSize').value = software.file_size || '';
    document.getElementById('downloadUrl').value = software.download_url || '';
    document.getElementById('softwareStatus').value = software.status || 'active';
    document.getElementById('imageUrl').value = software.image_url || '';
    
    // Show existing image if available
    if (software.image_url) {
        showImagePreview(software.image_url);
    }
    
    document.getElementById('softwareModalTitle').textContent = 'Edit Software';
    document.getElementById('softwareModal').style.display = 'flex';
}

// Delete software
async function deleteSoftware(softwareId) {
    if (!confirm('Are you sure you want to delete this software?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/software/${softwareId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Software deleted successfully', 'success');
            loadSoftwareData();
        } else {
            showMessage(data.error || 'Failed to delete software', 'error');
        }
    } catch (error) {
        console.error('Delete error:', error);
        showMessage('Failed to delete software', 'error');
    }
}

// Handle software form submission
async function handleSoftwareSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.disabled = true;
        submitBtn.classList.add('loading');
        
        let imageUrl = document.getElementById('imageUrl').value;
        
        // Upload image if a new file is selected
        if (uploadedImageFile) {
            try {
                imageUrl = await uploadImage(uploadedImageFile);
            } catch (error) {
                showMessage('Image upload failed: ' + error.message, 'error');
                return;
            }
        }
        
        const softwareData = {
            name: formData.get('name'),
            version: formData.get('version'),
            description: formData.get('description'),
            file_size: formData.get('file_size'),
            download_url: formData.get('download_url'),
            status: formData.get('status'),
            image_url: imageUrl
        };
        
        const url = currentEditingSoftware ? 
            `/api/admin/software/${currentEditingSoftware.id}` : 
            '/api/admin/software';
        
        const method = currentEditingSoftware ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(softwareData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage(
                currentEditingSoftware ? 'Software updated successfully' : 'Software added successfully',
                'success'
            );
            closeSoftwareModal();
            loadSoftwareData();
        } else {
            showMessage(data.error || 'Failed to save software', 'error');
        }
    } catch (error) {
        console.error('Submit error:', error);
        showMessage('Failed to save software', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.classList.remove('loading');
    }
}

// Close software modal
function closeSoftwareModal() {
    document.getElementById('softwareModal').style.display = 'none';
    resetSoftwareForm();
}

// Reset software form
function resetSoftwareForm() {
    document.getElementById('softwareForm').reset();
    removeImage();
    currentEditingSoftware = null;
    uploadedImageFile = null;
}

// Load stats data
async function loadStatsData() {
    try {
        const response = await fetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
            const statsContainer = document.getElementById('statsContent');
            statsContainer.innerHTML = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Total Software</h3>
                        <p>${data.stats.total_software}</p>
                    </div>
                    <div class="stat-card">
                        <h3>Active Software</h3>
                        <p>${data.stats.active_software}</p>
                    </div>
                    <div class="stat-card">
                        <h3>Total Downloads</h3>
                        <p>${data.stats.total_downloads}</p>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading stats data:', error);
    }
}

// Show message
function showMessage(message, type = 'info') {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());
    
    // Create new message
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    // Insert at top of main content
    const mainContent = document.querySelector('.main-content');
    const header = mainContent.querySelector('.content-header');
    mainContent.insertBefore(messageDiv, header.nextSibling);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Global functions for onclick handlers
window.editSoftware = editSoftware;
window.deleteSoftware = deleteSoftware;
window.closeSoftwareModal = closeSoftwareModal;
window.removeImage = removeImage;

