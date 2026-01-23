# 🔒 Security Configuration - GDG Certi Bee

## Access Control Rules

### ❌ BLOCKED - Direct File Access

These folders are **NEVER** accessible via URL:

```
❌ http://localhost:3000/backend/data/
❌ http://localhost:3000/backend/uploads/
❌ http://localhost:3000/backend/data/processed_participants.json
❌ http://localhost:3000/backend/uploads/template.png
```

**Why?** Direct access would expose:
- Participant email addresses
- Participant names
- Certificate templates
- Event information

### ✅ ALLOWED - Controlled API Access

Only these specific endpoints work:

```
✅ GET  /                       → User page (frontend/index.html)
✅ GET  /admin.html             → Admin page (admin/admin.html)
✅ POST /api/validate           → Validate email (controlled)
✅ GET  /api/template           → Get template (served, not direct access)
✅ POST /api/upload-csv         → Upload CSV (admin only)
✅ POST /api/upload-template    → Upload template (admin only)
✅ GET  /api/stats              → Statistics (admin only)
✅ GET  /api/health             → Server health check
```

## Data Flow Security

### User Certificate Generation

```
User enters email
    ↓
Backend validates email exists
    ↓
Backend returns: name + event (NO raw data)
    ↓
Frontend generates certificate
    ↓
User downloads certificate
```

**What users NEVER see:**
- Full participant list
- Other people's emails
- CSV files
- Template file directly

### Admin Upload Process

```
Admin uploads CSV
    ↓
Backend processes CSV
    ↓
Extracts: email + name + event
    ↓
Stores in: backend/data/processed_participants.json
    ↓
File NOT accessible via URL
```

## File System Protection

### Protected Directories

```
backend/
├── data/                    🔒 NOT served via HTTP
│   ├── *.json              🔒 NOT accessible
│   └── *.csv               🔒 NOT accessible
│
├── uploads/                 🔒 NOT served directly
│   └── template.png        ✅ Served via /api/template only
```

### How Protection Works

**Before (INSECURE):**
```javascript
// ❌ BAD - Anyone can access files
app.use('/uploads', express.static('uploads'));
app.use('/data', express.static('data'));

// Result: http://localhost:3000/uploads/template.png works
// Result: http://localhost:3000/data/participants.json works
```

**After (SECURE):**
```javascript
// ✅ GOOD - Controlled access only
app.get('/api/template', (req, res) => {
  // Server decides if/when to send file
  res.sendFile(templatePath);
});

// Result: http://localhost:3000/uploads/template.png → 404 Not Found
// Result: http://localhost:3000/data/participants.json → 404 Not Found
```

## Git Repository Protection

### .gitignore Settings

```gitignore
# 🔒 NEVER commit these
backend/data/
backend/uploads/
**/processed_participants.json
**/participants_*.csv
```

**Why?**
- GitHub repos are often public
- Even private repos can be exposed
- Git history preserves deleted files
- Prevents accidental data leaks

### What Gets Committed

```
✅ Source code (server.js, index.html)
✅ Styles (style.css)
✅ Documentation (README.md)
✅ Configuration (package.json)
❌ Participant data
❌ Certificate templates
❌ Uploaded files
```

## Attack Prevention

### 1. Path Traversal Prevention

```javascript
// ❌ VULNERABLE
app.get('/file/:filename', (req, res) => {
  res.sendFile(req.params.filename); // Can access ../../../etc/passwd
});

// ✅ SECURE - We don't use dynamic file access
app.get('/api/template', (req, res) => {
  const templatePath = path.join(__dirname, 'uploads', 'template.png');
  res.sendFile(templatePath); // Fixed path only
});
```

### 2. Email Injection Prevention

```javascript
// ✅ We sanitize emails
const email = req.body.email.toLowerCase().trim();
```

### 3. No Direct Database Exposure

```javascript
// ❌ BAD
app.get('/api/participants', (req, res) => {
  res.json(participants); // Exposes all data
});

// ✅ GOOD - We only validate one email at a time
app.post('/api/validate', (req, res) => {
  const participant = participants.find(p => p.email === email);
  if (participant) {
    res.json({ name: participant.name }); // Only return what's needed
  }
});
```

## Production Security Checklist

Before deploying to production:

### Required
- [ ] Change default ports if needed
- [ ] Set `NODE_ENV=production`
- [ ] Use HTTPS (not HTTP)
- [ ] Add rate limiting
- [ ] Set proper CORS origins
- [ ] Add logging for security events

### Recommended
- [ ] Add admin password protection
- [ ] Use environment variables for secrets
- [ ] Enable firewall rules
- [ ] Set up backup for participant data
- [ ] Add error monitoring (Sentry, etc.)
- [ ] Implement session management for admin

### Optional (Advanced)
- [ ] Add JWT authentication for admin
- [ ] Implement IP whitelisting for admin
- [ ] Add audit logs for admin actions
- [ ] Encrypt participant data at rest
- [ ] Add 2FA for admin access

## Environment Variables (Production)

Create `.env` file:

```bash
# Server
PORT=3000
NODE_ENV=production

# Security
ADMIN_PASSWORD=your-secure-password-here
SESSION_SECRET=random-string-here

# CORS (production frontend URL)
ALLOWED_ORIGINS=https://your-frontend-domain.com

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Monitoring & Alerts

### Log Security Events

```javascript
// Log admin actions
console.log(`[ADMIN] CSV uploaded: ${eventName} with ${count} participants`);
console.log(`[ADMIN] Template uploaded at ${new Date().toISOString()}`);

// Log validation attempts
console.log(`[USER] Certificate requested for: ${email}`);
```

### Monitor for Suspicious Activity

Watch for:
- Multiple failed email validations from same IP
- Rapid-fire requests to /api/validate
- Attempts to access /backend/data/ or /backend/uploads/
- Unusual admin activity patterns

## Incident Response

### If Data is Accidentally Exposed:

1. **Immediate**: Remove from public access
2. **Next**: Check server logs for who accessed it
3. **Then**: Rotate any exposed credentials
4. **Finally**: Notify affected participants if needed

### If Admin Access is Compromised:

1. **Immediate**: Change admin password
2. **Next**: Review admin action logs
3. **Then**: Check for unauthorized uploads
4. **Finally**: Regenerate certificates if needed

## Questions & Answers

**Q: Can users see other people's emails?**
A: No, validation is one-at-a-time, backend never sends full list.

**Q: Can someone download the participant CSV?**
A: No, CSV is stored in `backend/data/` which is not served via HTTP.

**Q: Can someone download the certificate template?**
A: Only via the controlled `/api/template` endpoint, which serves the file but doesn't expose the folder.

**Q: What if someone guesses the admin URL?**
A: Add password protection (shown in README). Without it, they can access admin panel.

**Q: Is the participant data encrypted?**
A: Not by default. For high-security needs, add encryption at rest.

---

**Last Updated**: January 2026
**Version**: 1.0
**Maintained by**: GDGoC VJIT