// ═══════════════════════════════════════════════════════════════════
//                      AUTHENTICATION SYSTEM 2026
// ═══════════════════════════════════════════════════════════════════

// ─────── Storage & Configuration ─────────────────────────────────
const AUTH_CONFIG = {
    storageKey: 'courseverse_users',
    sessionKey: 'courseverse_session',
    rememberMeKey: 'courseverse_remember',
    cookieName: 'courseverse_auth_token',
    cookieExpire: 30, // days
    guestKey: 'courseverse_guest'
};

// ─────── Utility Functions ──────────────────────────────────────

// Secure password hashing using SHA-256
function hashPassword(password, salt = null) {
    if (!salt) {
        salt = CryptoJS.lib.WordArray.random(128 / 8).toString();
    }
    const hash = CryptoJS.SHA256(salt + password).toString();
    return `${salt}:${hash}`;
}

// Verify password
function verifyPassword(plainPassword, hashedPassword) {
    const [salt, hash] = hashedPassword.split(':');
    const testHash = CryptoJS.SHA256(salt + plainPassword).toString();
    return testHash === hash;
}

// Generate secure token
function generateToken() {
    return CryptoJS.lib.WordArray.random(256 / 8).toString();
}

// ─────── User Database Management ──────────────────────────────

// Get all users from localStorage
function getAllUsers() {
    const usersJSON = localStorage.getItem(AUTH_CONFIG.storageKey);
    return usersJSON ? JSON.parse(usersJSON) : {};
}

// Save users to localStorage
function saveUsers(users) {
    localStorage.setItem(AUTH_CONFIG.storageKey, JSON.stringify(users));
}

// Register new user
function registerUser(fullName, email, password) {
    const users = getAllUsers();
    
    // Check if user already exists
    if (users[email]) {
        return { success: false, message: 'Email already registered. Try logging in.' };
    }
    
    // Validate email format
    if (!isValidEmail(email)) {
        return { success: false, message: 'Invalid email format.' };
    }
    
    // Validate password strength
    if (password.length < 8) {
        return { success: false, message: 'Password must be at least 8 characters.' };
    }
    
    // Create user record
    users[email] = {
        fullName,
        email,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
        lastLogin: null
    };
    
    saveUsers(users);
    return { success: true, message: 'Registration successful! Please log in.' };
}

// Validate email format
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// ─────── Session Management ──────────────────────────────────

// Create session
function createSession(email, rememberMe = false) {
    const user = getAllUsers()[email];
    if (!user) return null;
    
    const token = generateToken();
    const session = {
        token,
        email,
        fullName: user.fullName,
        loginTime: new Date().toISOString()
    };
    
    // Save to sessionStorage (clears on browser close)
    sessionStorage.setItem(AUTH_CONFIG.sessionKey, JSON.stringify(session));
    
    // If remember me, save as cookie and also to localStorage for long-term
    if (rememberMe) {
        setCookie(AUTH_CONFIG.cookieName, token, AUTH_CONFIG.cookieExpire);
        localStorage.setItem(AUTH_CONFIG.rememberMeKey, JSON.stringify(session));
    }
    
    // Update last login
    user.lastLogin = new Date().toISOString();
    const users = getAllUsers();
    users[email] = user;
    saveUsers(users);
    
    return session;
}

// Get current session
function getCurrentSession() {
    // Check sessionStorage first
    let sessionJSON = sessionStorage.getItem(AUTH_CONFIG.sessionKey);
    if (sessionJSON) return JSON.parse(sessionJSON);
    
    // Check for remember me
    const rememberMeJSON = localStorage.getItem(AUTH_CONFIG.rememberMeKey);
    if (rememberMeJSON && getCookie(AUTH_CONFIG.cookieName)) {
        return JSON.parse(rememberMeJSON);
    }
    
    return null;
}

// Guest Access
function enterAsGuest() {
    sessionStorage.setItem(AUTH_CONFIG.guestKey, 'true');
    updateUIAfterAuth();
}

function isGuest() {
    return sessionStorage.getItem(AUTH_CONFIG.guestKey) === 'true';
}

// Logout
function logout() {
    sessionStorage.removeItem(AUTH_CONFIG.sessionKey);
    sessionStorage.removeItem(AUTH_CONFIG.guestKey);
    localStorage.removeItem(AUTH_CONFIG.rememberMeKey);
    setCookie(AUTH_CONFIG.cookieName, '', -1); // Delete cookie
    // Redirect to home if on a protected page
    if (window.location.pathname.includes('courseverseHTML.html')) {
        updateUIAfterAuth();
    } else {
        window.location.href = 'courseverseHTML.html';
    }
}

// ─────── Login Authentication ──────────────────────────────────

// Login user
function loginUser(email, password) {
    const users = getAllUsers();
    const user = users[email];
    
    if (!user) {
        return { success: false, message: 'User not found. Please register first.' };
    }
    
    if (!verifyPassword(password, user.passwordHash)) {
        return { success: false, message: 'Invalid password. Please try again.' };
    }
    
    return { success: true, message: 'Login successful!' };
}

// ─────── UI Handlers ──────────────────────────────────────────

// Update UI after authentication
function updateUIAfterAuth() {
    const greetScreen = document.getElementById('greet-screen');
    const authModal = document.getElementById('auth-modal');
    const userMenu = document.getElementById('user-menu');
    const userGreeting = document.getElementById('user-greeting');
    const session = getCurrentSession();
    const guestMode = isGuest();
    
    if (session || guestMode) {
        // User has entered the site (Auth or Guest)
        if (greetScreen) greetScreen.classList.add('hidden');
        if (authModal) authModal.classList.add('hidden');

        if (session && userMenu) {
            userMenu.style.display = 'flex';
            const firstName = session.fullName.split(' ')[0];
            userGreeting.textContent = `Welcome, ${firstName}!`;
            allowCourseAccess();
        } else {
            if (userMenu) userMenu.style.display = 'none';
            blockCourseAccess();
        }
    } else {
        // Show greet screen if totally new
        if (greetScreen) greetScreen.classList.remove('hidden');
        if (userMenu) userMenu.style.display = 'none';
    }
}

// Block course access
function blockCourseAccess() {
    const courseLinks = document.querySelectorAll('a[href="courses.html"], a[href*=".html"]:not([href="courseverseHTML.html"])');
    courseLinks.forEach(link => {
        if (link.href.includes('perspective') || link.href.includes('lines') || link.href.includes('basic-strokes')) {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                alert('Please log in to access courses');
                showAuthModal('login');
            });
        }
    });
    
    // Prevent direct access to course pages
    const pageFile = window.location.pathname.split('/').pop();
    const coursePages = ['perspective.html', 'lines.html', 'basic-strokes.html'];
    
    if (coursePages.includes(pageFile)) {
        const session = getCurrentSession();
        if (!session || isGuest()) {
            if (isGuest()) alert('Course pages are not available to guests. Please register!');
            window.location.href = 'courseverseHTML.html';
        }
    }
}

// Allow course access
function allowCourseAccess() {
    const courseLinks = document.querySelectorAll('a[href="courses.html"], a[href*=".html"]:not([href="courseverseHTML.html"])');
    courseLinks.forEach(link => {
        // Remove the click handler by using a new clone
        const newLink = link.cloneNode(true);
        link.parentNode.replaceChild(newLink, link);
    });
}

// Show auth modal with specific tab
function showAuthModal(tab = 'login') {
    const authModal = document.getElementById('auth-modal');
    if (authModal) {
        authModal.classList.remove('hidden');
        setActiveAuthTab(tab);
    }
}

// Set active auth tab
function setActiveAuthTab(tabName) {
    // Remove active class from all tabs and forms
    document.querySelectorAll('.auth-tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
    document.getElementById('register-success')?.classList.remove('active');
    
    // Add active class to selected tab and form
    document.querySelector(`[data-tab="${tabName}"]`)?.classList.add('active');
    document.querySelector(`[data-form="${tabName}"]`)?.classList.add('active');
}

// ─────── Event Listeners ────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    // Initialize auth UI
    updateUIAfterAuth();
    
    // Auth tab switching
    document.querySelectorAll('.auth-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            setActiveAuthTab(tabName);
            // Clear messages
            document.querySelectorAll('.auth-message').forEach(msg => {
                msg.textContent = '';
                msg.className = 'auth-message';
            });
        });
    });
    
    // Login form handler
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            const rememberMe = document.getElementById('remember-me').checked;
            
            const loginResult = loginUser(email, password);
            const messageEl = document.getElementById('login-message');
            
            if (loginResult.success) {
                createSession(email, rememberMe);
                messageEl.textContent = loginResult.message;
                messageEl.className = 'auth-message success';
                
                // Reset form
                loginForm.reset();
                
                // Update UI
                setTimeout(() => {
                    updateUIAfterAuth();
                }, 500);
            } else {
                messageEl.textContent = loginResult.message;
                messageEl.className = 'auth-message error';
            }
        });
    }
    
    // Register form handler
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const fullName = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;
            const confirmPassword = document.getElementById('register-confirm').value;
            
            // Validate passwords match
            if (password !== confirmPassword) {
                const messageEl = document.getElementById('register-message');
                messageEl.textContent = 'Passwords do not match.';
                messageEl.className = 'auth-message error';
                return;
            }
            
            const registerResult = registerUser(fullName, email, password);
            const messageEl = document.getElementById('register-message');
            
            if (registerResult.success) {
                registerForm.reset();
                
                // Show custom success screen
                document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
                document.getElementById('register-success').classList.add('active');
                document.querySelectorAll('.auth-tab-btn').forEach(b => b.classList.remove('active'));
            } else {
                messageEl.textContent = registerResult.message;
                messageEl.className = 'auth-message error';
            }
        });
    }
    
    // Logout button handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            logout();
            alert('You have been logged out.');
        });
    }
});

// ═══════════════════════════════════════════════════════════════════
//                     ORIGINAL MOBILE MENU CODE
// ═══════════════════════════════════════════════════════════════════

// Mobile Menu Script
const menuToggle = document.querySelector('.menu-toggle');
const navMenu = document.getElementById('nav-menu');

if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('active');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    // Close menu when a link is clicked
    navMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            menuToggle.setAttribute('aria-expanded', 'false');
        });
    });
}

// Run when page loads
console.log("Inline script running");
if (!getCookie("visited")) {
    setCookie("visited", "true", 7);
    console.log("First visit! Cookie created.");
} else {
    console.log("Welcome back!");
}