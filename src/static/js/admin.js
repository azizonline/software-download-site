// Global variables
let currentAdmin = null;
let allSoftware = [];
let currentEditingSoftware = null;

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
        });
    });
    
    // Add buttons
    document.getElementById('addSoftwareBtn').addEventListener('click', showAddSoftwareModal);
    
    // Close modals on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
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
            showError(data.error || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        showError('Login failed. Please try again.');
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
        showLogin();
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
    adminUsername.textContent = currentAdmin.username;
    loadDashboardData();
}

// Handle navigation
function handleNavigation(e) {
    e.preventDefault();
    
    const section = e.target.closest('.nav-item').getAttribute('data-section');
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    e.target.closest('.nav-item').classList.add('active');
    
    // Show corresponding section
    document.querySelectorAll('.content-section').forEach(section => section.style.display = 'none');
    document.getElementById(section + 'Section').style.display = 'block';
    
    // Update page title
    const titles = {
        dashboard: 'Dashboard',
        software: 'Manage Software',
        stats: 'Statistics'
    };
    pageTitle.textContent = titles[section];
    
    // Load section data
    switch (section) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'software':
            loadSoftwareData();
            break;        case 'stats':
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
            document.getElementById('totalCategories').textContent = stats.total_categories;
            
            // Update recent downloads
            const recentDownloads = document.getElementById('recentDownloads');
            if (stats.recent_downloads.length > 0) {
                recentDownloads.innerHTML = stats.recent_downloads.map(download => `
                    <div class="recent-item">
                        <div>
                            <strong>Software ID: ${download.software_id}</strong>
                            <br>
                            <small>${new Date(download.download_date).toLocaleString()}</small>
                        </div>
                        <div>
                            <small>${download.ip_address}</small>
                        </div>
                    </div>
                `).join('');
            } else {
                recentDownloads.innerHTML = '<p>No recent downloads</p>';
            }
            
            // Update top software
            const topSoftware = document.getElementById('topSoftware');
            if (stats.top_software.length > 0) {
                topSoftware.innerHTML = stats.top_software.map(software => `
                    <div class="top-item">
                        <div>
                            <strong>${escapeHtml(software.name)}</strong>
                            <br>
                            <small>v${escapeHtml(software.version || 'N/A')}</small>
                        </div>
                        <div>
                            <strong>${software.download_count} downloads</strong>
                        </div>
                    </div>
                `).join('');
            } else {
                topSoftware.innerHTML = '<p>No software data</p>';
            }
        }
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Load software data
async function loadSoftwareData() {
    try {
        const softwareResponse = await fetch(\"/api/admin/software\");
        
        const softwareData = await softwareResponse.json();
        
        if (softwareData.success) {
            allSoftware = softwareData.software;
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
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No software found</td></tr>';
        return;
    }
    
    tbody.innerHTML = allSoftware.map(software => `
        <tr>
            <td><strong>${escapeHtml(software.name)}</strong></td>
            <td>${escapeHtml(software.version || 'N/A')}</td>
            <td>${escapeHtml(software.category_name || 'Uncategorized')}</td>
            <td>${escapeHtml(software.file_size || 'Unknown')}</td>
            <td>${software.download_count || 0}</td>
            <td>
                <span class="status-badge status-${software.status}">
                    ${software.status.charAt(0).toUpperCase() + software.status.slice(1)}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-warning" onclick="editSoftware(${software.id})">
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



// Load stats data
async function loadStatsData() {
    try {
        const response = await fetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
            const statsContent = document.getElementById('statsContent');
            const stats = data.stats;
            
            statsContent.innerHTML = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-download"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.total_software}</h3>
                            <p>Total Software</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-eye"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.active_software}</h3>
                            <p>Active Software</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-arrow-down"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.total_downloads}</h3>
                            <p>Total Downloads</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-folder"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.total_categories}</h3>
                            <p>Categories</p>
                        </div>
                    </div>
                </div>
                
                <div class="dashboard-content">
                    <div class="dashboard-card">
                        <h3>Recent Downloads (${stats.recent_downloads.length})</h3>
                        <div class="recent-list">
                            ${stats.recent_downloads.length > 0 ? 
                                stats.recent_downloads.map(download => `
                                    <div class="recent-item">
                                        <div>
                                            <strong>Software ID: ${download.software_id}</strong>
                                            <br>
                                            <small>${new Date(download.download_date).toLocaleString()}</small>
                                        </div>
                                        <div>
                                            <small>${download.ip_address}</small>
                                        </div>
                                    </div>
                                `).join('') : 
                                '<p>No recent downloads</p>'
                            }
                        </div>
                    </div>
                    <div class="dashboard-card">
                        <h3>Top Downloaded Software</h3>
                        <div class="top-list">
                            ${stats.top_software.length > 0 ? 
                                stats.top_software.map(software => `
                                    <div class="top-item">
                                        <div>
                                            <strong>${escapeHtml(software.name)}</strong>
                                            <br>
                                            <small>v${escapeHtml(software.version || 'N/A')}</small>
                                        </div>
                                        <div>
                                            <strong>${software.download_count} downloads</strong>
                                        </div>
                                    </div>
                                `).join('') : 
                                '<p>No software data</p>'
                            }
                        </div>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading stats data:', error);
    }
}

// Software modal functions
function showAddSoftwareModal() {
    currentEditingSoftware = null;
    document.getElementById('softwareModalTitle').textContent = 'Add Software';
    document.getElementById('softwareForm').reset();
    document.getElementById('softwareModal').style.display = 'block';
}

function editSoftware(id) {
    const software = allSoftware.find(s => s.id === id);
    if (!software) return;
    
    currentEditingSoftware = software;
    document.getElementById('softwareModalTitle').textContent = 'Edit Software';
    
    // Populate form
    document.getElementById('softwareName').value = software.name;
    document.getElementById('softwareVersion').value = software.version || '';
    document.getElementById('softwareDescription').value = software.description || '';
    document.getElementById('softwareCategory').value = software.category_id;
    document.getElementById('softwareSize').value = software.file_size || '';
    document.getElementById('downloadUrl').value = software.download_url;
    document.getElementById('softwareStatus').value = software.status;
    
    document.getElementById('softwareModal').style.display = 'block';
}

function closeSoftwareModal() {
    document.getElementById('softwareModal').style.display = 'none';
    currentEditingSoftware = null;
}

// Handle software form submission
async function handleSoftwareSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const softwareData = {
        name: formData.get('name'),
        version: formData.get('version'),
        description: formData.get('description'),
        category_id: parseInt(formData.get('category_id')),
        file_size: formData.get('file_size'),
        download_url: formData.get('download_url'),
        status: formData.get('status')
    };
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        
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
            showSuccess(currentEditingSoftware ? 'Software updated successfully' : 'Software added successfully');
            closeSoftwareModal();
            loadSoftwareData();
        } else {
            showError(data.error || 'Operation failed');
        }
    } catch (error) {
        console.error('Software save error:', error);
        showError('Operation failed. Please try again.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// Delete software
async function deleteSoftware(id) {
    const software = allSoftware.find(s => s.id === id);
    if (!software) return;
    
    if (!confirm(`Are you sure you want to delete "${software.name}"?`)) return;
    
    try {
        const response = await fetch(`/api/admin/software/${id}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccess('Software deleted successfully');
            loadSoftwareData();
        } else {
            showError(data.error || 'Delete failed');
        }
    } catch (error) {
        console.error('Delete error:', error);
        showError('Delete failed. Please try again.');
    }
}







// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showSuccess(message) {
    showToast(message, 'success');
}

function showError(message) {
    showToast(message, 'error');
}

function showToast(message, type) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 2rem;
        border-radius: 8px;
        z-index: 3000;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        color: white;
        font-weight: 500;
    `;
    
    if (type === 'success') {
        toast.style.background = '#28a745';
    } else {
        toast.style.background = '#dc3545';
    }
    
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (document.body.contains(toast)) {
            document.body.removeChild(toast);
        }
    }, 5000);
}

