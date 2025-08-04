// User Features JavaScript

class UserFeatures {
    constructor() {
        this.currentUser = null;
        this.currentTab = 'favorites';
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkAuthStatus();
    }

    bindEvents() {
        // User menu toggle
        const userMenuToggle = document.getElementById('userMenuToggle');
        const userMenu = document.getElementById('userMenu');
        
        if (userMenuToggle && userMenu) {
            userMenuToggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                userMenu.classList.toggle('active');
            });

            // Close menu when clicking outside
            document.addEventListener('click', (e) => {
                if (!userMenu.contains(e.target) && !userMenuToggle.contains(e.target)) {
                    userMenu.classList.remove('active');
                }
            });
        }

        // Auth form toggles
        const showRegister = document.getElementById('showRegister');
        const showLogin = document.getElementById('showLogin');
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');

        if (showRegister) {
            showRegister.addEventListener('click', (e) => {
                e.preventDefault();
                loginForm.style.display = 'none';
                registerForm.style.display = 'block';
            });
        }

        if (showLogin) {
            showLogin.addEventListener('click', (e) => {
                e.preventDefault();
                registerForm.style.display = 'none';
                loginForm.style.display = 'block';
            });
        }

        // Form submissions
        const loginFormElement = document.getElementById('loginFormElement');
        const registerFormElement = document.getElementById('registerFormElement');
        const profileForm = document.getElementById('profileForm');

        if (loginFormElement) {
            loginFormElement.addEventListener('submit', (e) => this.handleLogin(e));
        }

        if (registerFormElement) {
            registerFormElement.addEventListener('submit', (e) => this.handleRegister(e));
        }

        if (profileForm) {
            profileForm.addEventListener('submit', (e) => this.handleProfileUpdate(e));
        }

        // Menu buttons
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        const profileBtn = document.getElementById('profileBtn');
        const favoritesBtn = document.getElementById('favoritesBtn');
        const historyBtn = document.getElementById('historyBtn');

        if (loginBtn) {
            loginBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showAuthSection();
                this.showLoginForm();
            });
        }

        if (registerBtn) {
            registerBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showAuthSection();
                this.showRegisterForm();
            });
        }

        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => this.handleLogout(e));
        }

        if (profileBtn) {
            profileBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showDashboard();
                this.switchTab('profile');
            });
        }

        if (favoritesBtn) {
            favoritesBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showDashboard();
                this.switchTab('favorites');
            });
        }

        if (historyBtn) {
            historyBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.showDashboard();
                this.switchTab('history');
            });
        }

        // Tab buttons
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-tab');
                this.switchTab(tab);
            });
        });
    }

    async checkAuthStatus() {
        try {
            const response = await fetch('/api/public/check');
            const data = await response.json();
            
            if (data.authenticated) {
                this.currentUser = data.user;
                this.updateUIForAuthenticatedUser();
                this.showDashboard();
                this.loadUserData();
            } else {
                this.updateUIForGuestUser();
                this.showAuthSection();
            }
        } catch (error) {
            console.error('Error checking auth status:', error);
            this.updateUIForGuestUser();
            this.showAuthSection();
        }
    }

    updateUIForAuthenticatedUser() {
        const userDisplayName = document.getElementById('userDisplayName');
        const userMenuHeader = document.getElementById('userMenuHeader');
        const userMenuItems = document.getElementById('userMenuItems');
        const authenticatedMenu = document.getElementById('authenticatedMenu');
        const dashboardUsername = document.getElementById('dashboardUsername');

        if (userDisplayName) {
            userDisplayName.innerHTML = `<i class="fas fa-user"></i> ${this.currentUser.username}`;
        }

        if (userMenuHeader) {
            userMenuHeader.innerHTML = `<i class="fas fa-user-circle"></i> <span>${this.currentUser.username}</span>`;
        }

        if (userMenuItems) {
            userMenuItems.style.display = 'none';
        }

        if (authenticatedMenu) {
            authenticatedMenu.style.display = 'block';
        }

        if (dashboardUsername) {
            dashboardUsername.textContent = this.currentUser.username;
        }
    }

    updateUIForGuestUser() {
        const userDisplayName = document.getElementById('userDisplayName');
        const userMenuHeader = document.getElementById('userMenuHeader');
        const userMenuItems = document.getElementById('userMenuItems');
        const authenticatedMenu = document.getElementById('authenticatedMenu');

        if (userDisplayName) {
            userDisplayName.innerHTML = 'Account';
        }

        if (userMenuHeader) {
            userMenuHeader.innerHTML = '<i class="fas fa-user-circle"></i> <span>Please log in</span>';
        }

        if (userMenuItems) {
            userMenuItems.style.display = 'block';
        }

        if (authenticatedMenu) {
            authenticatedMenu.style.display = 'none';
        }
    }

    showAuthSection() {
        const authSection = document.getElementById('authSection');
        const dashboardSection = document.getElementById('dashboardSection');

        if (authSection) authSection.style.display = 'block';
        if (dashboardSection) dashboardSection.style.display = 'none';
    }

    showDashboard() {
        const authSection = document.getElementById('authSection');
        const dashboardSection = document.getElementById('dashboardSection');

        if (authSection) authSection.style.display = 'none';
        if (dashboardSection) dashboardSection.style.display = 'block';
    }

    showLoginForm() {
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');

        if (loginForm) loginForm.style.display = 'block';
        if (registerForm) registerForm.style.display = 'none';
    }

    showRegisterForm() {
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');

        if (loginForm) loginForm.style.display = 'none';
        if (registerForm) registerForm.style.display = 'block';
    }

    switchTab(tabName) {
        // Update tab buttons
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-tab') === tabName) {
                btn.classList.add('active');
            }
        });

        // Update tab panes
        const tabPanes = document.querySelectorAll('.tab-pane');
        tabPanes.forEach(pane => {
            pane.classList.remove('active');
        });

        const activePane = document.getElementById(`${tabName}Tab`);
        if (activePane) {
            activePane.classList.add('active');
        }

        this.currentTab = tabName;

        // Load tab-specific data
        if (tabName === 'favorites') {
            this.loadFavorites();
        } else if (tabName === 'history') {
            this.loadHistory();
        } else if (tabName === 'profile') {
            this.loadProfile();
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const data = {
            username: formData.get('username'),
            password: formData.get('password')
        };

        this.showLoading();

        try {
            const response = await fetch('/api/public/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.currentUser = result.user;
                this.updateUIForAuthenticatedUser();
                this.showDashboard();
                this.loadUserData();
                this.showNotification('Login successful!', 'success');
                e.target.reset();
            } else {
                this.showNotification(result.error || 'Login failed', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showNotification('Login failed. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const data = {
            username: formData.get('username'),
            email: formData.get('email'),
            password: formData.get('password')
        };

        this.showLoading();

        try {
            const response = await fetch('/api/public/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.currentUser = result.user;
                this.updateUIForAuthenticatedUser();
                this.showDashboard();
                this.loadUserData();
                this.showNotification('Registration successful!', 'success');
                e.target.reset();
            } else {
                this.showNotification(result.error || 'Registration failed', 'error');
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showNotification('Registration failed. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async handleLogout(e) {
        e.preventDefault();

        try {
            await fetch('/api/public/logout', {
                method: 'POST'
            });

            this.currentUser = null;
            this.updateUIForGuestUser();
            this.showAuthSection();
            this.showNotification('Logged out successfully!', 'success');
        } catch (error) {
            console.error('Logout error:', error);
            this.showNotification('Logout failed', 'error');
        }
    }

    async handleProfileUpdate(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const data = {};
        
        if (formData.get('email')) {
            data.email = formData.get('email');
        }
        
        if (formData.get('password')) {
            data.password = formData.get('password');
        }

        if (Object.keys(data).length === 0) {
            this.showNotification('No changes to save', 'error');
            return;
        }

        this.showLoading();

        try {
            const response = await fetch('/api/public/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.currentUser = result.user;
                this.updateUIForAuthenticatedUser();
                this.showNotification('Profile updated successfully!', 'success');
                // Clear password field
                document.getElementById('profilePassword').value = '';
            } else {
                this.showNotification(result.error || 'Profile update failed', 'error');
            }
        } catch (error) {
            console.error('Profile update error:', error);
            this.showNotification('Profile update failed. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async loadUserData() {
        try {
            const response = await fetch('/api/user/profile');
            const data = await response.json();
            
            if (response.ok) {
                const stats = data.profile.statistics;
                
                document.getElementById('totalDownloads').textContent = stats.downloads;
                document.getElementById('totalFavorites').textContent = stats.favorites;
                document.getElementById('totalReviews').textContent = stats.reviews;
            }
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    async loadFavorites() {
        try {
            const response = await fetch('/api/user/favorites');
            const data = await response.json();
            
            if (response.ok) {
                this.renderFavorites(data.favorites);
            }
        } catch (error) {
            console.error('Error loading favorites:', error);
        }
    }

    async loadHistory() {
        try {
            const response = await fetch('/api/user/download-history');
            const data = await response.json();
            
            if (response.ok) {
                this.renderHistory(data.downloads);
            }
        } catch (error) {
            console.error('Error loading history:', error);
        }
    }

    loadProfile() {
        if (this.currentUser) {
            document.getElementById('profileEmail').value = this.currentUser.email;
        }
    }

    renderFavorites(favorites) {
        const favoritesList = document.getElementById('favoritesList');
        
        if (!favorites || favorites.length === 0) {
            favoritesList.innerHTML = '<p>No favorites yet. Start exploring software!</p>';
            return;
        }

        favoritesList.innerHTML = favorites.map(fav => `
            <div class="software-card">
                <div class="software-header">
                    <div>
                        <div class="software-title">${fav.software.name}</div>
                        <div class="software-version">v${fav.software.version}</div>
                    </div>
                    <button class="favorite-btn active" onclick="userFeatures.removeFavorite(${fav.software.id})">
                        <i class="fas fa-heart"></i>
                    </button>
                </div>
                <div class="software-description">${fav.software.description}</div>
                <div class="software-meta">
                    <span>Size: ${fav.software.file_size}</span>
                    <span>Added: ${new Date(fav.created_date).toLocaleDateString()}</span>
                </div>
            </div>
        `).join('');
    }

    renderHistory(downloads) {
        const historyList = document.getElementById('historyList');
        
        if (!downloads || downloads.length === 0) {
            historyList.innerHTML = '<p>No download history yet.</p>';
            return;
        }

        historyList.innerHTML = downloads.map(download => `
            <div class="history-item">
                <div class="history-icon">
                    <i class="fas fa-download"></i>
                </div>
                <div class="history-info">
                    <div class="history-title">${download.software.name}</div>
                    <div class="history-date">${new Date(download.download_date).toLocaleString()}</div>
                </div>
                <div class="history-actions">
                    <button class="btn btn-sm btn-primary" onclick="window.open('${download.software.download_url}', '_blank')">
                        <i class="fas fa-download"></i> Download Again
                    </button>
                </div>
            </div>
        `).join('');
    }

    async removeFavorite(softwareId) {
        try {
            const response = await fetch(`/api/user/favorites/${softwareId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showNotification('Removed from favorites', 'success');
                this.loadFavorites();
                this.loadUserData(); // Update stats
            } else {
                this.showNotification('Failed to remove favorite', 'error');
            }
        } catch (error) {
            console.error('Error removing favorite:', error);
            this.showNotification('Failed to remove favorite', 'error');
        }
    }

    showLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.classList.add('active');
        }
    }

    hideLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.classList.remove('active');
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        const notificationText = document.getElementById('notificationText');
        
        if (notification && notificationText) {
            notificationText.textContent = message;
            notification.className = `notification ${type}`;
            notification.classList.add('show');
            
            setTimeout(() => {
                notification.classList.remove('show');
            }, 3000);
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.userFeatures = new UserFeatures();
});

