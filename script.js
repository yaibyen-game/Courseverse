// ═══════════════════════════════════════════════════════════════════
//                      FIREBASE AUTH & FIRESTORE 2026
// ═══════════════════════════════════════════════════════════════════

import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// State tracking
let currentUser = null;

// ─────── Storage & Configuration ─────────────────────────────────
const AUTH_CONFIG = {
    guestKey: 'courseverse_guest',
    storageKey: 'courseverse_users',
    sessionKey: 'courseverse_session',
    rememberMeKey: 'courseverse_remember',
    cookieName: 'courseverse_auth_token',
    cookieExpire: 30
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

// Logout
async function logout() {
    await signOut(auth);
    sessionStorage.removeItem(AUTH_CONFIG.guestKey);
    window.location.href = 'index.html';
}

// ─────── Login Authentication ──────────────────────────────────

// Login user
async function loginUser(email, password) {
    try {
        await signInWithEmailAndPassword(auth, email, password);
        return { success: true, message: 'Login successful!' };
    } catch (error) {
        return { success: false, message: 'Invalid email or password.' };
    }
}

// ─────── UI Handlers ──────────────────────────────────────────

// Update UI after authentication
async function updateUIAfterAuth() {
    const authModal = document.getElementById('auth-modal');
    const userMenu = document.getElementById('user-menu');
    const userGreeting = document.getElementById('user-greeting');
    const guestMode = sessionStorage.getItem(AUTH_CONFIG.guestKey) === 'true';
    const pageFile = window.location.pathname.split('/').pop().split('?')[0];
    const isWelcomePage = !pageFile || pageFile === 'index.html' || pageFile === 'welcome.html';
    const isPublicPage = isWelcomePage || pageFile === 'about.html';
    
    if (currentUser || guestMode) {
        // If user is logged in but on landing page, redirect to the dashboard/home
        if (isWelcomePage) {
            window.location.href = 'courseverseHTML.html';
            return;
        }

        // Update Modal visibility
        if (authModal) authModal.classList.add('hidden');
        
        // Update Nav Menu
        if (currentUser && userMenu) {
            userMenu.style.display = 'flex';
            // Fetch display name from Firestore
            const userDoc = await getDoc(doc(db, "users", currentUser.uid));
            if (userDoc.exists()) {
                const firstName = userDoc.data().fullName.split(' ')[0];
                userGreeting.textContent = `Welcome, ${firstName}!`;
            }
            allowCourseAccess();
        } else {
            if (userMenu) userMenu.style.display = 'none';
            blockCourseAccess();
        }
    } else {
        // Not logged in: Redirect to welcome if trying to access main site
        if (!isPublicPage) {
            window.location.href = 'index.html';
        }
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
    const coursePages = ['perspective.html', 'lines.html', 'basic-strokes.html', 'dashboard.html', 'courses.html'];
    
    if (coursePages.includes(pageFile) && pageFile !== "") {
        const guestMode = sessionStorage.getItem(AUTH_CONFIG.guestKey) === 'true';
        if (!currentUser && !guestMode) {
            window.location.href = 'index.html';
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

// Update progress for a specific course
async function updateCourseProgress(courseId, percentage) {
    if (!currentUser) return;
    const userRef = doc(db, "users", currentUser.uid);
    await updateDoc(userRef, {
        [`progress.${courseId}`]: percentage
    });
}

// Calculate progress based on steps (e.g., Step 2 of 4 = 50%)
function recordStepProgress(courseId, currentStep, totalSteps) {
    const percentage = Math.floor((currentStep / totalSteps) * 100);
    updateCourseProgress(courseId, percentage);
    return percentage;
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

// Listen for Firebase Auth State Changes
onAuthStateChanged(auth, (user) => {
    currentUser = user;
    updateUIAfterAuth();
});

document.addEventListener('DOMContentLoaded', () => {
    // Initialize auth UI

    // Guest button handler
    const guestBtn = document.getElementById('guest-btn');
    if (guestBtn) {
        guestBtn.addEventListener('click', enterAsGuest);
    }

    // Success state button handler
    const successLoginBtn = document.getElementById('success-login-btn');
    if (successLoginBtn) {
        successLoginBtn.addEventListener('click', () => setActiveAuthTab('login'));
    }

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
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            const loginResult = await loginUser(email, password);
            const messageEl = document.getElementById('login-message');
            
            if (loginResult.success) {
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
        registerForm.addEventListener('submit', async (e) => {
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
            
            const registerResult = await registerUser(fullName, email, password);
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

// Expose functions to window for HTML event handlers
window.showAuthModal = showAuthModal;
window.setActiveAuthTab = setActiveAuthTab;
window.enterAsGuest = enterAsGuest;
window.logout = logout;
window.recordStepProgress = recordStepProgress;

// Run when page loads
console.log("Inline script running");
if (!getCookie("visited")) {
    setCookie("visited", "true", 7);
    console.log("First visit! Cookie created.");
} else {
    console.log("Welcome back!");
}