const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const XLSX = require('xlsx');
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
      const ext = path.extname(file.originalname);
      cb(null, `participants_${timestamp}${ext}`);
    } else if (file.fieldname === 'template') {
      cb(null, 'template.png');
    }
  }
});

const upload = multer({ storage });

// Store processed participants data
const participantsFile = path.join(dataDir, 'processed_participants.json');

// Smart column finder - works with any CSV format
function findColumn(headers, patterns) {
  return headers.find(h => 
    patterns.some(pattern => h.toLowerCase().includes(pattern.toLowerCase()))
  );
}

// Process CSV/Excel file for team-based structure
function processFile(filePath, eventName) {
  return new Promise((resolve, reject) => {
    const ext = path.extname(filePath).toLowerCase();
    
    // Handle Excel files (.xlsx, .xls)
    if (ext === '.xlsx' || ext === '.xls') {
      try {
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet);
        
        if (data.length === 0) {
          reject(new Error('Excel file is empty'));
          return;
        }
        
        const headers = Object.keys(data[0]);
        console.log('Excel columns found:', headers);
        
        const teams = processTeamData(data, headers, eventName);
        resolve(teams);
        
      } catch (error) {
        reject(new Error('Failed to parse Excel file: ' + error.message));
      }
    } 
    // Handle CSV files
    else {
      const results = [];
      let headers = [];
      
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('headers', (headerList) => {
          headers = headerList;
          console.log('CSV columns found:', headers);
        })
        .on('data', (row) => results.push(row))
        .on('end', () => {
          const teams = processTeamData(results, headers, eventName);
          resolve(teams);
        })
        .on('error', reject);
    }
  });
}

// Process team data from parsed rows
function processTeamData(data, headers, eventName) {
  const teams = {};
  
  // Find leader email column
  const leaderEmailCol = findColumn(headers, [
    'Leader Email', 
    'Leader E-mail', 
    'Team Leader Email',
    'Lead Email',
    'Leader Mail'
  ]);
  
  if (!leaderEmailCol) {
    console.error('Available columns:', headers);
    throw new Error(`No "Leader Email" column found. Available columns: ${headers.join(', ')}`);
  }
  
  // Find team name column
  const teamNameCol = findColumn(headers, ['Team Name', 'Team']);
  
  console.log(`Using columns - Leader Email: "${leaderEmailCol}", Team Name: "${teamNameCol}"`);
  
  data.forEach(row => {
    const leaderEmail = row[leaderEmailCol]?.toString().trim().toLowerCase();
    if (!leaderEmail) return;
    
    const teamName = row[teamNameCol]?.toString().trim() || 'Unknown Team';
    
    // Initialize team if not exists
    if (!teams[leaderEmail]) {
      teams[leaderEmail] = {
        leaderEmail: leaderEmail,
        teamName: teamName,
        event: eventName,
        members: []
      };
    }
    
    // Find all member columns
    headers.forEach(header => {
      // Look for Member Name columns (Member N Member Name, Member 1 Member Name, etc.)
      if (header.toLowerCase().includes('member') && 
          header.toLowerCase().includes('name') && 
          !header.toLowerCase().includes('email') &&
          !header.toLowerCase().includes('phone')) {
        
        const memberName = row[header]?.toString().trim();
        if (memberName && memberName !== '') {
          // Find corresponding email (if exists)
          const emailHeader = header.replace(/name/i, 'Email');
          const memberEmail = row[emailHeader]?.toString().trim().toLowerCase() || '';
          
          teams[leaderEmail].members.push({
            name: memberName,
            email: memberEmail
          });
        }
      }
    });
  });
  
  return Object.values(teams);
}

// Load processed teams
function loadTeams() {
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

// Save processed teams
function saveTeams(teams) {
  fs.writeFileSync(participantsFile, JSON.stringify(teams, null, 2));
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

// 1. Upload and process CSV (ADMIN ONLY)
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
    const newTeams = await processFile(uploadedFile, eventName.trim());
    
    if (newTeams.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No valid teams found in CSV' 
      });
    }
    
    // Count total members
    const totalMembers = newTeams.reduce((sum, team) => sum + team.members.length, 0);
    
    let allTeams = loadTeams();
    
    // Remove old entries for this event
    allTeams = allTeams.filter(t => t.event !== eventName.trim());
    
    // Add new teams
    allTeams = [...allTeams, ...newTeams];
    
    saveTeams(allTeams);
    
    res.json({ 
      success: true, 
      message: `Successfully processed ${newTeams.length} teams with ${totalMembers} members for "${eventName}"`,
      count: totalMembers,
      teams: newTeams.length,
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

// 3. Get events list
app.get('/api/events', (req, res) => {
  try {
    const teams = loadTeams();
    const events = [...new Set(teams.map(t => t.event))];
    res.json({ events });
  } catch (error) {
    res.status(500).json({ events: [] });
  }
});

// 4. Validate LEADER EMAIL and get team members
app.post('/api/validate-leader', (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.json({ 
        valid: false, 
        message: 'Email is required' 
      });
    }
    
    const teams = loadTeams();
    const team = teams.find(
      t => t.leaderEmail === email.toLowerCase().trim()
    );
    
    if (team) {
      res.json({ 
        valid: true, 
        teamName: team.teamName,
        event: team.event,
        members: team.members,
        totalMembers: team.members.length
      });
    } else {
      res.json({ 
        valid: false, 
        message: 'Leader email not found in our records' 
      });
    }
  } catch (error) {
    res.status(500).json({ valid: false, message: error.message });
  }
});

// 5. Check if template exists
app.get('/api/template-exists', (req, res) => {
  const templatePath = path.join(uploadsDir, 'template.png');
  res.json({ exists: fs.existsSync(templatePath) });
});

// 6. Get template image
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
  const teams = loadTeams();
  const totalMembers = teams.reduce((sum, team) => sum + team.members.length, 0);
  
  const stats = {
    totalTeams: teams.length,
    totalMembers: totalMembers,
    events: [...new Set(teams.map(t => t.event))],
    eventStats: {}
  };
  
  teams.forEach(team => {
    if (!stats.eventStats[team.event]) {
      stats.eventStats[team.event] = {
        teams: 0,
        members: 0
      };
    }
    stats.eventStats[team.event].teams++;
    stats.eventStats[team.event].members += team.members.length;
  });
  
  res.json(stats);
});

// 8. Health check
app.get('/api/health', (req, res) => {
  const teams = loadTeams();
  const totalMembers = teams.reduce((sum, t) => sum + t.members.length, 0);
  
  res.json({ 
    status: 'running',
    timestamp: new Date().toISOString(),
    teams: teams.length,
    members: totalMembers
  });
});

// 9. Debug: Check CSV columns (temporary - for debugging)
app.post('/api/check-csv', upload.single('csv'), (req, res) => {
  const csvPath = req.file.path;
  const headers = [];
  
  fs.createReadStream(csvPath)
    .pipe(csv())
    .on('headers', (headerList) => {
      headers.push(...headerList);
    })
    .on('data', () => {}) // Just read one row
    .on('end', () => {
      res.json({
        success: true,
        columns: headers,
        totalColumns: headers.length
      });
      
      // Delete temporary file
      fs.unlinkSync(csvPath);
    })
    .on('error', (err) => {
      res.status(500).json({ success: false, message: err.message });
    });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════╗
║                                                    ║
║        🐝 GDG Certi Bee - Server Running           ║
║           (Team-Based Certificate System)          ║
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
║   📋 Leaders: Enter your email                     ║
║   📥 Download: All team certificates at once       ║
║                                                    ║
╚════════════════════════════════════════════════════╝
  `);
});