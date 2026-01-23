# 🐝 GDG Certi Bee - Certificate Generator

A secure certificate generation system for Google Developer Groups events.

## 🔒 Security Features

- ✅ **No direct file access**: Data and uploads folders are NOT accessible via URL
- ✅ **Server-side validation**: All certificates validated against backend database
- ✅ **Hidden admin panel**: Admin page not linked from user interface
- ✅ **Email-only authentication**: Users can only generate certificates for registered emails
- ✅ **Data isolation**: Participant data never exposed to frontend

## 🏗️ Project Structure

```
certificate-generator/
├── backend/
│   ├── server.js                    # Main server
│   ├── data/                        # 🔒 PRIVATE - participant data
│   │   ├── processed_participants.json
│   │   └── participants_*.csv
│   ├── uploads/                     # 🔒 PRIVATE - certificate templates
│   │   └── template.png
│   └── package.json
│
├── admin/
│   └── admin.html                   # 🔐 Admin interface (hidden)
│
└── frontend/
    ├── index.html                   # 👥 Public user page
    └── style.css                    # Neon theme styles
```

## 🚀 Setup Instructions

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Start Server

```bash
npm start
```

Server will run on `http://localhost:3000`

## 📖 Usage

### For Users (Public)

1. Visit: `http://localhost:3000`
2. Enter your registered email
3. Click "Find My Certificate"
4. Download your certificate

### For Admins (Private)

1. Visit: `http://localhost:3000/admin.html` (not publicly linked)
2. Upload participant CSV with event name
3. Upload certificate template (PNG)
4. View statistics

## 📊 CSV Format

Your participant CSV should have these columns (auto-detected):

```csv
Email,First Name,Last Name
john@example.com,John,Doe
jane@example.com,Jane,Smith
```

**Supported column names:**
- Email: `Email`, `E-mail`, `Mail`, `Email Address`
- First Name: `First Name`, `FirstName`, `First_Name`, `FName`
- Last Name: `Last Name`, `LastName`, `Last_Name`, `LName`

## 🔐 Security Model

### What Users CANNOT Do:
- ❌ Access participant data
- ❌ View uploaded templates directly
- ❌ Upload files
- ❌ Generate certificates for other people
- ❌ Access admin panel

### What's Protected:
- 🔒 `/backend/data/` - Participant information
- 🔒 `/backend/uploads/` - Certificate templates
- 🔒 CSV files with email addresses
- 🔒 Processed participant JSON

### How It Works:
1. User enters email
2. Backend checks if email exists in database
3. If valid, backend sends name + event to frontend
4. Frontend generates certificate using Canvas API
5. No sensitive data leaves the server

## 🎨 Customization

### Adjust Certificate Text Position

Edit `frontend/index.html`, find the `generateCertificate()` function:

```javascript
// Participant name position
const nameY = height * 0.53;  // Adjust percentage (0.50 - 0.60)

// Event name position
const eventY = height * 0.575; // Adjust percentage (0.55 - 0.65)
```

### Change Fonts

```javascript
// Name font
ctx.font = 'italic bold 60px Georgia';

// Event font
ctx.font = 'italic bold 34px Arial';
```

### Change Colors

Edit `frontend/style.css`:

```css
/* Neon green */
--neon-green: #00ff41;

/* Neon blue */
--neon-blue: #00d4ff;

/* Neon pink */
--neon-pink: #ff006e;
```

## 🌐 Deployment

### Backend (Heroku/Render/Railway)

1. Create `.env` file:
```
PORT=3000
NODE_ENV=production
```

2. Deploy backend
3. Update API URL in frontend files

### Frontend (Netlify/Vercel)

1. Deploy `frontend/` folder
2. Deploy `admin/` folder separately (private subdomain)

## 🛡️ Production Security Recommendations

### 1. Add Environment Variables

```bash
# backend/.env
ADMIN_PASSWORD=your-secure-password
PORT=3000
```

### 2. Add Admin Password Protection

In `admin/admin.html`, add at the top of `<script>`:

```javascript
const password = prompt('Enter admin password:');
if (password !== 'YOUR_PASSWORD') {
  window.location.href = '/';
}
```

### 3. Use HTTPS in Production

Update API URLs from `http://` to `https://`

### 4. Rate Limiting

Add to `server.js`:

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

## 📝 API Endpoints

| Endpoint | Method | Access | Description |
|----------|--------|--------|-------------|
| `/` | GET | Public | User page |
| `/admin.html` | GET | Private | Admin page |
| `/api/validate` | POST | Public | Validate email |
| `/api/template` | GET | Public | Get template (controlled) |
| `/api/upload-csv` | POST | Admin | Upload participants |
| `/api/upload-template` | POST | Admin | Upload template |
| `/api/stats` | GET | Admin | View statistics |
| `/api/health` | GET | Public | Server status |

## 🐛 Troubleshooting

### Issue: "Template not found"
**Solution**: Admin must upload template via admin panel first

### Issue: "Email not found"
**Solution**: Admin must upload CSV with participant emails first

### Issue: Certificate text misaligned
**Solution**: Adjust `nameY` and `eventY` percentages in `index.html`

### Issue: Cannot access admin page
**Solution**: Manually type URL: `http://localhost:3000/admin.html`

## 📂 Data Not Included in Git

The following folders are ignored (for security):
- `backend/data/` - Contains participant emails and names
- `backend/uploads/` - Contains certificate templates
- `node_modules/` - Dependencies

⚠️ **IMPORTANT**: Never commit participant data or certificate templates to GitHub!

## 🔄 Version History

- **v1.0** - Initial release
  - Email-based certificate generation
  - Admin panel for uploads
  - Smart CSV parser
  - Neon cyberpunk theme
  - Secure data handling

## 👥 Credits

Made with ❤️ by GDGoC VJIT

## 📄 License

MIT License - See LICENSE file for details

## 🤝 Support

For issues or questions, contact the GDGoC VJIT team.

---

**Remember**: Keep your `backend/data/` and `backend/uploads/` folders secure and never share them publicly! 🔒