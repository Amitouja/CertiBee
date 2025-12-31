# 🎓 Certificate Generator

A simple, modular certificate generator that validates participants via CSV and generates personalized certificates from PNG templates.

## Features

- ✅ CSV-based participant validation
- ✅ Custom certificate templates (PNG)
- ✅ Automatic text overlay on certificates
- ✅ Email and event validation
- ✅ Downloadable PNG certificates
- ✅ Admin panel for uploads
- ✅ Easy integration with existing websites

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Image Processing**: Canvas API
- **File Handling**: Multer

## Project Structure

```
certificate-generator/
├── frontend/
│   ├── index.html      # User interface
│   ├── admin.html      # Admin upload page
│   ├── style.css       # Styling
├── backend/
│   ├── server.js       # Main server
│   ├── uploads/        # Stores CSV and template
│   └── package.json    
├── .gitignore
└── README.md
```

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd certificate-generator
```

### 2. Install Dependencies

```bash
cd backend
npm install
```

### 3. Start the Server

```bash
npm start
```

Server will run on `http://localhost:3000`

## Usage

### Admin Side (Setup)

1. Go to `http://localhost:3000/admin.html`
2. Upload a CSV file with this format:
   ```csv
   email,name,event
   john@example.com,John Doe,Workshop 2024
   jane@example.com,Jane Smith,Hackathon 2024
   ```
3. Upload a PNG certificate template (designed in Canva or similar)

### User Side

1. Go to `http://localhost:3000`
2. Enter email address
3. Select event
4. Click "Generate Certificate"
5. Certificate downloads automatically

## CSV Format

Your CSV **must** have these columns:

| Column | Description | Example |
|--------|-------------|---------|
| email  | Participant email | john@example.com |
| name   | Full name to print | John Doe |
| event  | Event identifier | Workshop 2024 |

## Certificate Template Guidelines

- **Format**: PNG (recommended 1920x1080 or A4 dimensions)
- **Design**: Leave space in the center for the name
- **Tools**: Canva, Photoshop, Figma
- The system will automatically center the name on the certificate

## Customizing Text Position

To adjust where the name appears on the certificate, edit `server.js`:

```javascript
// Find this line (around line 110):
const centerY = canvas.height / 2;

// Change to position name higher or lower:
const centerY = canvas.height / 2 + 50;  // Move down 50px
const centerY = canvas.height / 2 - 50;  // Move up 50px
```

## Customizing Text Style

In `server.js`, modify these lines:

```javascript
ctx.font = 'bold 60px Arial';  // Change font size and family
ctx.fillStyle = '#000000';     // Change color (hex code)
ctx.textAlign = 'center';      // Change alignment
```

## Integration with Existing Website

### Option 1: Copy Frontend Only

Copy the contents of `frontend/` to your existing project and update the API URL:

```javascript
// In index.html and admin.html, change:
const API_URL = 'http://localhost:3000/api';
// To your deployed backend URL:
const API_URL = 'https://your-backend.com/api';
```

### Option 2: Embed as Button

Add this to your dashboard:

```html
<button onclick="window.location.href='certificate-generator/index.html'">
  Generate Certificate
</button>
```

### Option 3: iframe Integration

```html
<iframe src="certificate-generator/index.html" width="100%" height="600px"></iframe>
```

## Deployment

### Backend (Heroku)

```bash
heroku create your-app-name
git push heroku main
```

### Backend (Render/Railway)

1. Connect your GitHub repo
2. Set build command: `npm install`
3. Set start command: `npm start`

### Frontend (Netlify/Vercel)

Deploy the `frontend/` folder separately and update API URLs.

## Environment Variables (Optional)

Create a `.env` file:

```
PORT=3000
NODE_ENV=production
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/upload-csv` | POST | Upload participants CSV |
| `/api/upload-template` | POST | Upload certificate template |
| `/api/events` | GET | Get list of events |
| `/api/validate` | POST | Validate email + event |
| `/api/generate-certificate` | POST | Generate certificate |

## Troubleshooting

### "Template not uploaded yet"
- Make sure you've uploaded a PNG template via admin panel

### "Email not found for this event"
- Check CSV format is correct
- Verify email spelling matches exactly
- Ensure event name matches

### Text not showing on certificate
- Try adjusting the Y position in server.js
- Check if template image loaded correctly
- Verify font size isn't too large

## Future Enhancements

- [ ] Add database support (MongoDB/PostgreSQL)
- [ ] Multiple template support
- [ ] Custom text positioning UI
- [ ] Email delivery system
- [ ] Certificate verification QR codes
- [ ] Batch certificate generation

## License

MIT

## Contributing

Pull requests welcome! For major changes, please open an issue first.

## Support

For questions or issues, please open a GitHub issue.