// Global variables
let allSoftware = [];
let allCategories = [];
let currentFilter = 'all';
let currentView = 'grid';

// DOM elements
const softwareGrid = document.getElementById('softwareGrid');
const loadingSpinner = document.getElementById('loadingSpinner');
const noResults = document.getElementById('noResults');
const searchInput = document.getElementById('searchInput');
const categoriesContainer = document.getElementById('categoriesContainer');
const downloadModal = document.getElementById('downloadModal');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
});

// Initialize the application
async function initializeApp() {
    try {
        showLoading();
        await Promise.all([loadCategories(), loadSoftware()]);
        hideLoading();
        renderSoftware();
    } catch (error) {
        console.error('Error initializing app:', error);
        hideLoading();
        // Show software grid even if there's an error, just with empty data
        renderSoftware();
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search functionality
    searchInput.addEventListener('input', debounce(handleSearch, 300));
    
    // View toggle
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', handleViewToggle);
    });
    
    // Category filter
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('category-btn')) {
            handleCategoryFilter(e);
        }
    });
    
    // Modal functionality
    document.querySelector('.close-btn').addEventListener('click', closeModal);
    document.getElementById('cancelDownload').addEventListener('click', closeModal);
    document.getElementById('startDownload').addEventListener('click', handleDownload);
    
    // Close modal on outside click
    downloadModal.addEventListener('click', function(e) {
        if (e.target === downloadModal) {
            closeModal();
        }
    });
    
    // Mobile menu toggle
    document.querySelector('.mobile-menu-btn').addEventListener('click', toggleMobileMenu);
}

// Load categories from API
async function loadCategories() {
    try {
        const response = await fetch('/api/categories');
        const data = await response.json();
        
        if (data.success) {
            allCategories = data.categories;
            renderCategories();
        } else {
            console.error('Failed to load categories:', data.error);
            allCategories = [];
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        allCategories = [];
    }
}

// Load software from API
async function loadSoftware() {
    try {
        const response = await fetch('/api/software');
        const data = await response.json();
        
        if (data.success) {
            allSoftware = data.software;
        } else {
            console.error('Failed to load software:', data.error);
            allSoftware = [];
        }
    } catch (error) {
        console.error('Error loading software:', error);
        allSoftware = [];
    }
}

// Render categories
function renderCategories() {
    const categoryIcons = {
        'Productivity': 'fas fa-briefcase',
        'Games': 'fas fa-gamepad',
        'Development': 'fas fa-code',
        'Media': 'fas fa-photo-video',
        'Utilities': 'fas fa-tools'
    };
    
    categoriesContainer.innerHTML = allCategories.map(category => `
        <button class="category-btn" data-category="${category.id}">
            <i class="${categoryIcons[category.name] || 'fas fa-folder'}"></i>
            ${category.name}
        </button>
    `).join('');
}

// Render software grid
function renderSoftware() {
    const filteredSoftware = getFilteredSoftware();
    
    if (filteredSoftware.length === 0) {
        softwareGrid.style.display = 'none';
        noResults.style.display = 'block';
        return;
    }
    
    softwareGrid.style.display = 'grid';
    noResults.style.display = 'none';
    
    softwareGrid.className = `software-grid ${currentView === 'list' ? 'list-view' : ''}`;
    
    softwareGrid.innerHTML = filteredSoftware.map(software => `
        <div class="software-card" data-id="${software.id}">
            <div class="software-header">
                <div class="software-icon">
                    ${software.image_url ? 
                        `<img src="${software.image_url}" alt="${escapeHtml(software.name)}" class="software-image">` : 
                        '<i class="fas fa-download"></i>'
                    }
                </div>
                <div class="software-info">
                    <h3>${escapeHtml(software.name)}</h3>
                    <div class="software-version">Version ${escapeHtml(software.version || 'N/A')}</div>
                </div>
            </div>
            <div class="software-description">
                ${escapeHtml(software.description || 'No description available')}
            </div>
            <div class="software-meta">
                <span class="software-size">${escapeHtml(software.file_size || 'Unknown size')}</span>
                <span class="download-count">
                    <i class="fas fa-download"></i> ${software.download_count || 0}
                </span>
            </div>
            <div class="software-actions">
                <button class="btn btn-primary download-btn" data-id="${software.id}">
                    <i class="fas fa-download"></i>
                    Download
                </button>
                <button class="btn btn-secondary info-btn" data-id="${software.id}">
                    <i class="fas fa-info-circle"></i>
                    Info
                </button>
            </div>
        </div>
    `).join('');
    
    // Add event listeners to download buttons
    document.querySelectorAll('.download-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const softwareId = this.getAttribute('data-id');
            showDownloadModal(softwareId);
        });
    });
    
    // Add event listeners to info buttons
    document.querySelectorAll('.info-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const softwareId = this.getAttribute('data-id');
            showSoftwareInfo(softwareId);
        });
    });
}

// Get filtered software based on search and category
function getFilteredSoftware() {
    let filtered = allSoftware;
    
    // Filter by category
    if (currentFilter !== 'all') {
        filtered = filtered.filter(software => software.category_id == currentFilter);
    }
    
    // Filter by search term
    const searchTerm = searchInput.value.toLowerCase().trim();
    if (searchTerm) {
        filtered = filtered.filter(software => 
            software.name.toLowerCase().includes(searchTerm) ||
            (software.description && software.description.toLowerCase().includes(searchTerm)) ||
            (software.category_name && software.category_name.toLowerCase().includes(searchTerm))
        );
    }
    
    return filtered;
}

// Handle search input
function handleSearch() {
    renderSoftware();
}

// Handle view toggle
function handleViewToggle(e) {
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    currentView = e.target.getAttribute('data-view');
    renderSoftware();
}

// Handle category filter
function handleCategoryFilter(e) {
    document.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    currentFilter = e.target.getAttribute('data-category');
    renderSoftware();
}

// Show download modal
function showDownloadModal(softwareId) {
    const software = allSoftware.find(s => s.id == softwareId);
    if (!software) return;
    
    document.getElementById('downloadSoftwareName').textContent = software.name;
    document.getElementById('downloadSoftwareVersion').textContent = `Version: ${software.version || 'N/A'}`;
    document.getElementById('downloadSoftwareSize').textContent = `Size: ${software.file_size || 'Unknown'}`;
    
    // Store software ID for download
    downloadModal.setAttribute('data-software-id', softwareId);
    
    downloadModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Handle download
async function handleDownload() {
    const softwareId = downloadModal.getAttribute('data-software-id');
    const startBtn = document.getElementById('startDownload');
    const progressFill = document.querySelector('.progress-fill');
    const progressText = document.querySelector('.download-progress p');
    
    try {
        startBtn.disabled = true;
        startBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        
        // Simulate progress
        progressText.textContent = 'Preparing download...';
        progressFill.style.width = '30%';
        
        // Record download and get URL
        const response = await fetch(`/api/download/${softwareId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            progressFill.style.width = '100%';
            progressText.textContent = 'Starting download...';
            
            // Update download count in local data
            const software = allSoftware.find(s => s.id == softwareId);
            if (software) {
                software.download_count = (software.download_count || 0) + 1;
                renderSoftware();
            }
            
            // Handle direct download based on the response
            setTimeout(() => {
                if (data.direct_download) {
                    // For transfer.it and other direct download links
                    // Create a temporary link and trigger download without opening new tab
                    const link = document.createElement('a');
                    link.href = data.download_url;
                    link.download = data.software_name || 'download';
                    link.style.display = 'none';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    
                    // Show success notification
                    showNotification(`Download started: ${data.software_name}`, 'success');
                } else {
                    // For other links, open in new tab
                    window.open(data.download_url, '_blank');
                }
                closeModal();
            }, 1000);
        } else {
            throw new Error(data.error || 'Download failed');
        }
    } catch (error) {
        console.error('Download error:', error);
        progressText.textContent = 'Download failed. Please try again.';
        progressFill.style.width = '0%';
        startBtn.disabled = false;
        startBtn.innerHTML = '<i class="fas fa-download"></i> Try Again';
        
        showError('Download failed: ' + error.message);
    }
}

// Show software info
function showSoftwareInfo(softwareId) {
    const software = allSoftware.find(s => s.id == softwareId);
    if (!software) return;
    
    alert(`Software: ${software.name}\nVersion: ${software.version || 'N/A'}\nCategory: ${software.category_name || 'Uncategorized'}\nSize: ${software.file_size || 'Unknown'}\nDownloads: ${software.download_count || 0}\n\nDescription: ${software.description || 'No description available'}`);
}

// Close modal
function closeModal() {
    downloadModal.style.display = 'none';
    document.body.style.overflow = 'auto';
    
    // Reset modal state
    const startBtn = document.getElementById('startDownload');
    const progressFill = document.querySelector('.progress-fill');
    const progressText = document.querySelector('.download-progress p');
    
    startBtn.disabled = false;
    startBtn.innerHTML = '<i class="fas fa-download"></i> Start Download';
    progressFill.style.width = '0%';
    progressText.textContent = 'Preparing download...';
}

// Toggle mobile menu
function toggleMobileMenu() {
    const navLinks = document.querySelector('.nav-links');
    navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
}

// Show loading spinner
function showLoading() {
    loadingSpinner.style.display = 'block';
    softwareGrid.style.display = 'none';
    noResults.style.display = 'none';
}

// Hide loading spinner
function hideLoading() {
    loadingSpinner.style.display = 'none';
}

// Show error message
function showError(message) {
    // Create a simple toast notification
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #f44336;
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        z-index: 3000;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        document.body.removeChild(toast);
    }, 5000);
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}


// Show notification message
function showNotification(message, type = 'success') {
    // Create a toast notification
    const toast = document.createElement('div');
    const bgColor = type === 'success' ? '#4CAF50' : '#f44336';
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        z-index: 3000;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        font-size: 0.9rem;
        max-width: 300px;
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (document.body.contains(toast)) {
            document.body.removeChild(toast);
        }
    }, 4000);
}

