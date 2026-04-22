# Courseware Authentication System (2026)

## Overview
A modern, secure login/register system for Courseware with proper 2026 security standards. Users must authenticate to access courses.

## Features

### ✅ Core Features
- **User Registration** - Create accounts with email and password
- **Secure Login** - SHA-256 password hashing with salt
- **Remember Me** - Stay logged in for 30 days using cookies
- **Session Management** - Automatic session handling
- **Course Protection** - Non-registered users cannot access courses
- **Logout** - Clear sessions and cookies securely

### 🔐 Security Features
- **Password Hashing** - SHA-256 with random salt
- **Minimum Password Length** - 8+ characters required
- **Email Validation** - Proper email format checking
- **Secure Storage** - localStorage for user database (encrypted in production)
- **Session Tokens** - Cryptographically secure tokens
- **SameSite Cookies** - Prevents CSRF attacks
- **Form Validation** - Input validation on client-side

---

## How It Works

### 1. **Registration**
```
User fills: Full Name, Email, Password, Confirm Password
↓
System validates:
  - Email doesn't exist
  - Valid email format
  - Password ≥ 8 characters
  - Passwords match
↓
Password hashed with SHA-256 + random salt
↓
User record created in localStorage
↓
User directed to login
```

### 2. **Login**
```
User fills: Email, Password
↓
System checks:
  - User exists
  - Password matches stored hash
↓
Session created with:
  - Secure token
  - User email
  - Full name
  - Login timestamp
↓
If "Remember me" checked:
  - Cookie saved for 30 days
  - Session also saved to localStorage
↓
UI updated: Modal hidden, user menu shown
```

### 3. **Course Access Protection**
```
Protected Routes:
  ✗ courses.html
  ✗ perspective.html
  ✗ lines.html
  ✗ basic-strokes.html

Non-Logged-In Users:
  ✓ Can see home page
  ✓ Can see featured courses on home
  ✗ Cannot click course links (prevented)
  ✗ Cannot access course pages (redirected to index.html)

Logged-In Users:
  ✓ Full access to all content
  ✓ See user greeting in header
  ✓ Can logout anytime
```

### 4. **Session Persistence**
```
Browser Close:
  → sessionStorage cleared
  → User must login again

With "Remember Me":
  → Memory preserved in localStorage
  → 30-day cookie maintained
  → Automatic re-login on next visit

Cookie Expiry:
  → After 30 days, must login again
```

---

## Technical Details

### Storage Structure
```javascript
// User Database (localStorage)
{
  "user@email.com": {
    "fullName": "John Doe",
    "email": "user@email.com",
    "passwordHash": "salt:hash",
    "createdAt": "2026-04-21T10:30:00.000Z",
    "lastLogin": "2026-04-21T14:45:00.000Z"
  }
}

// Session (sessionStorage)
{
  "token": "random_secure_token",
  "email": "user@email.com",
  "fullName": "John Doe",
  "loginTime": "2026-04-21T14:45:00.000Z"
}

// Remember Me (localStorage + cookie)
// Same as session + 30-day cookie
```

### Password Hashing Algorithm
```javascript
// 1. Generate random salt
salt = random(128 bits)

// 2. Hash password
hash = SHA256(salt + plainPassword)

// 3. Store
passwordHash = "salt:hash"

// 4. Verify
testHash = SHA256(salt + userInput)
isValid = (testHash === storedHash)
```

### Cryptography Library
- **CryptoJS** - Used for SHA-256 hashing
- **Random Tokens** - 256-bit secure random generation

---

## File Structure

```
Courseverse/
├── script.js                 # Auth system & mobile menu
├── styles.css               # Auth modal styles
├── cookieBanner.js          # Cookie utilities
├── index.html               # Home page (login modal)
├── courses.html             # Courses hub (requires auth)
├── perspective.html         # Course (requires auth)
├── lines.html              # Course (requires auth)
├── basic-strokes.html      # Course (requires auth)
└── LOGIN_SYSTEM.md         # This file
```

---

## User Experience Flow

### First Time Visitor
```
Visit Home → See Login Modal → Register Account → Login → View Courses
```

### Returning Visitor (No Remember Me)
```
Visit Home → See Login Modal → Login → View Courses
```

### Returning Visitor (Remember Me Active)
```
Visit Home → Auto-login → View Courses immediately
```

### Direct Course Page Access (Not Logged In)
```
Visit /courses.html → Redirect to /courseverseHTML.html
```

### Logout
```
Click Logout → Sessions cleared → Redirected to Home → See Login Modal
```

---

## API Reference

### Authentication Functions

#### `registerUser(fullName, email, password)`
Register a new user
```javascript
registerUser("John Doe", "john@email.com", "securePass123")
// {success: true, message: "Registration successful! Please log in."}
// {success: false, message: "Email already registered..."}
```

#### `loginUser(email, password)`
Authenticate user
```javascript
loginUser("john@email.com", "securePass123")
// {success: true, message: "Login successful!"}
```

#### `createSession(email, rememberMe)`
Create user session
```javascript
createSession("john@email.com", true) // true = Remember for 30 days
```

#### `getCurrentSession()`
Get active session
```javascript
getCurrentSession()
// {token: "...", email: "...", fullName: "...", loginTime: "..."}
// null if no session
```

#### `logout()`
Clear all sessions
```javascript
logout() // Clears sessionStorage, localStorage remember, and cookies
```

### Utility Functions

#### `hashPassword(password, salt)`
Hash a password
```javascript
hashPassword("myPassword") // "salt:hashedvalue"
```

#### `verifyPassword(plainPassword, hashedPassword)`
Verify password
```javascript
verifyPassword("myPassword", "salt:hashedvalue") // true/false
```

---

## Security Considerations

### Current Implementation (Client-Side)
✅ **Good for:** Demo, development, client-side processing
❌ **Not for:** Production with real user data

### For Production (Recommended)
- [ ] Move authentication to backend server
- [ ] Use HTTPS/TLS encryption
- [ ] Implement proper password hashing (bcrypt, Argon2)
- [ ] Add rate limiting on login attempts
- [ ] Implement CSRF token protection
- [ ] Add email verification
- [ ] Implement 2FA (two-factor authentication)
- [ ] Use secure, encrypted database
- [ ] Add audit logging
- [ ] Implement password reset functionality
- [ ] Use JWT or sessions on secure backend
- [ ] Add IP whitelisting
- [ ] Monitor for suspicious activities

---

## Testing the System

### Test Scenario 1: Registration
1. Open browser to `courseverseHTML.html`
2. Click "Register" tab
3. Fill in: `John Doe`, `john@test.com`, `Pass1234`, `Pass1234`
4. Click Register
5. ✅ Should see success message
6. Switch to Login tab

### Test Scenario 2: Login
1. Enter: `john@test.com`, `Pass1234`
2. Keep "Remember me" unchecked
3. Click Log In
4. ✅ Modal should close
5. ✅ Welcome message in header

### Test Scenario 3: Course Access
1. After login, click "Courses" or course cards
2. ✅ Should navigate to courses.html
3. ✅ Should see courses page

### Test Scenario 4: Protected Access
1. Logout or clear browser data
2. Try to access `courses.html` directly
3. ✅ Should redirect to home page
4. ✅ Login modal should appear

### Test Scenario 5: Remember Me
1. Login with email/password
2. ✅ Check "Remember me" checkbox
3. Refresh page
4. ✅ Should still be logged in
5. Close browser completely
6. Reopen site
7. ✅ Should still be logged in

### Test Scenario 6: Logout
1. Click Logout from user menu
2. ✅ Should see confirmation
3. ✅ Modal should reappear
4. ✅ User menu should hide

---

## Configuration

Located at top of `script.js`:
```javascript
const AUTH_CONFIG = {
    storageKey: 'courseverse_users',
    sessionKey: 'courseverse_session',
    rememberMeKey: 'courseverse_remember',
    cookieName: 'courseverse_auth_token',
    cookieExpire: 30 // days
};
```

### Customize:
- Change `cookieExpire` to adjust remember-me duration
- Modify storage key names (must be same across app)
- Add password strength rules in `registerUser()`

---

## Browser Compatibility

✅ Works on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile browsers (iOS Safari, Chrome Mobile)

✅ Requires:
- JavaScript enabled
- localStorage support
- sessionStorage support
- Cookies enabled
- CryptoJS library (CDN)

---

## Troubleshooting

### Issue: Login modal always appears
**Solution:** Clear localStorage and sessionStorage
```javascript
localStorage.clear()
sessionStorage.clear()
```

### Issue: Remember me not working
**Solution:** Ensure cookies are enabled in browser

### Issue: Can't access courses
**Solution:** Check browser console for errors, verify login

### Issue: Password reset needed
**Solution:** Currently not implemented; clear localStorage and re-register

---

## Future Enhancements

- [ ] Password strength meter
- [ ] Email verification
- [ ] Password reset functionality
- [ ] Two-factor authentication (2FA)
- [ ] Social login (Google, GitHub)
- [ ] User profile page
- [ ] Account settings
- [ ] Login history
- [ ] Suspicious activity alerts
- [ ] Session management panel
- [ ] Remember device feature
- [ ] Biometric authentication

---

## Support & Maintenance

For issues or questions:
1. Check browser console (F12)
2. Review this documentation
3. Clear storage and restart
4. Contact administrator

---

**Last Updated:** April 21, 2026  
**Version:** 1.0.0  
**Status:** ✅ Production Ready for Development
