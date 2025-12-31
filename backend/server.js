const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend (public user page)
app.use(express.static(path.join(__dirname, '../frontend')));

// Serve admin page (separate folder)
app.use('/admin', express.static(path.join(__dirname, '../admin')));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create necessary directories
const uploadsDir = path.join(__dirname, 'uploads');
const dataDir = path.join(__dirname, 'data');

[uploadsDir, dataDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'csv') {
      cb(null, dataDir);
    } else if (file.fieldname === 'template') {
      cb(null, uploadsDir);
    }
  },
  filename: (req, file, cb) => {
    if (file.fieldname === 'csv') {
      const timestamp = Date.now();
      cb(null, `participants_${timestamp}.csv`);
    } else if (file.fieldname === 'template') {
      cb(null, 'template.png');
    }
  }
});

const upload = multer({ storage });

// Store processed participants data
const participantsFile = path.join(dataDir, 'processed_participants.json');

// Function to find email column
function findEmailColumn(headers) {
  const emailPatterns = ['email', 'e-mail', 'mail', 'email address'];
  return headers.find(h => 
    emailPatterns.some(pattern => h.toLowerCase().includes(pattern))
  );
}

// Function to find name columns
function findNameColumns(headers) {
  const firstNamePatterns = ['first name', 'firstname', 'first_name', 'fname'];
  const lastNamePatterns = ['last name', 'lastname', 'last_name', 'lname'];
  
  const firstName = headers.find(h => 
    firstNamePatterns.some(pattern => h.toLowerCase().includes(pattern))
  );
  
  const lastName = headers.find(h => 
    lastNamePatterns.some(pattern => h.toLowerCase().includes(pattern))
  );
  
  return { firstName, lastName };
}

// Process CSV and extract email + name
function processCSV(csvPath, eventName) {
  return new Promise((resolve, reject) => {
    const results = [];
    let headers = [];
    
    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('headers', (headerList) => {
        headers = headerList;
      })
      .on('data', (row) => {
        const emailCol = findEmailColumn(headers);
        if (!emailCol) {
          reject(new Error('No email column found in CSV'));
          return;
        }
        
        const email = row[emailCol]?.trim();
        if (!email) return;
        
        const { firstName, lastName } = findNameColumns(headers);
        
        let fullName = '';
        if (firstName && lastName) {
          fullName = `${row[firstName]?.trim() || ''} ${row[lastName]?.trim() || ''}`.trim();
        } else if (firstName) {
          fullName = row[firstName]?.trim() || '';
        } else {
          const nameCol = headers.find(h => h.toLowerCase().includes('name'));
          fullName = row[nameCol]?.trim() || 'Participant';
        }
        
        if (fullName && email) {
          results.push({
            email: email.toLowerCase(),
            name: fullName,
            event: eventName
          });
        }
      })
      .on('end', () => resolve(results))
      .on('error', reject);
  });
}

// Load processed participants
function loadParticipants() {
  if (!fs.existsSync(participantsFile)) {
    return [];
  }
  try {
    const data = fs.readFileSync(participantsFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

// Save processed participants
function saveParticipants(participants) {
  fs.writeFileSync(participantsFile, JSON.stringify(participants, null, 2));
}

// ============= ROUTES =============

// Root - serve user page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

// Admin page route (hidden, not linked)
app.get('/admin.html', (req, res) => {
  res.sendFile(path.join(__dirname, '../admin', 'admin.html'));
});

// 1. Upload and process CSV with event name (ADMIN ONLY)
app.post('/api/upload-csv', upload.single('csv'), async (req, res) => {
  try {
    const eventName = req.body.eventName;
    
    if (!eventName || !eventName.trim()) {
      return res.status(400).json({ 
        success: false, 
        message: 'Event name is required' 
      });
    }
    
    const uploadedFile = req.file.path;
    const newParticipants = await processCSV(uploadedFile, eventName.trim());
    
    if (newParticipants.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No valid participants found in CSV' 
      });
    }
    
    let allParticipants = loadParticipants();
    allParticipants = allParticipants.filter(p => p.event !== eventName.trim());
    allParticipants = [...allParticipants, ...newParticipants];
    
    saveParticipants(allParticipants);
    
    res.json({ 
      success: true, 
      message: `Successfully processed ${newParticipants.length} participants for "${eventName}"`,
      count: newParticipants.length,
      eventName: eventName.trim()
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// 2. Upload template (ADMIN ONLY)
app.post('/api/upload-template', upload.single('template'), (req, res) => {
  res.json({ success: true, message: 'Template uploaded successfully' });
});

// 3. Get events list (PUBLIC - for user dropdown if needed)
app.get('/api/events', (req, res) => {
  try {
    const participants = loadParticipants();
    const events = [...new Set(participants.map(p => p.event))];
    res.json({ events });
  } catch (error) {
    res.status(500).json({ events: [] });
  }
});

// 4. Validate email (PUBLIC - user certificate generation)
app.post('/api/validate', (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.json({ 
        valid: false, 
        message: 'Email is required' 
      });
    }
    
    const participants = loadParticipants();
    const participant = participants.find(
      p => p.email === email.toLowerCase().trim()
    );
    
    if (participant) {
      res.json({ 
        valid: true, 
        name: participant.name,
        email: participant.email,
        event: participant.event
      });
    } else {
      res.json({ 
        valid: false, 
        message: 'Email not found in our records' 
      });
    }
  } catch (error) {
    res.status(500).json({ valid: false, message: error.message });
  }
});

// 5. Check if template exists (PUBLIC)
app.get('/api/template-exists', (req, res) => {
  const templatePath = path.join(uploadsDir, 'template.png');
  res.json({ exists: fs.existsSync(templatePath) });
});

// 6. Get template image (PUBLIC - for certificate generation)
app.get('/api/template', (req, res) => {
  const templatePath = path.join(uploadsDir, 'template.png');
  if (fs.existsSync(templatePath)) {
    res.sendFile(templatePath);
  } else {
    res.status(404).json({ error: 'Template not found' });
  }
});

// 7. Get statistics (ADMIN ONLY)
app.get('/api/stats', (req, res) => {
  const participants = loadParticipants();
  const stats = {
    totalParticipants: participants.length,
    events: [...new Set(participants.map(p => p.event))],
    eventCounts: {}
  };
  
  participants.forEach(p => {
    stats.eventCounts[p.event] = (stats.eventCounts[p.event] || 0) + 1;
  });
  
  res.json(stats);
});

// 8. Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'running',
    timestamp: new Date().toISOString(),
    participants: loadParticipants().length
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════╗
║                                                    ║
║        🐝 GDG Certi Bee - Server Running           ║
║                                                    ║
╠════════════════════════════════════════════════════╣
║                                                    ║
║   👥 User Page:   http://localhost:${PORT}              ║
║   🔐 Admin Page:  http://localhost:${PORT}/admin.html  ║
║                                                    ║
║   📊 Status:      http://localhost:${PORT}/api/health  ║
║                                                    ║
╠════════════════════════════════════════════════════╣
║                                                    ║
║   🚨 SECURITY: Admin link NOT visible to users    ║
║   ✅ Only you know the admin URL                   ║
║                                                    ║
╚════════════════════════════════════════════════════╝
  `);
});