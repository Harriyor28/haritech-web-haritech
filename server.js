import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import session from 'express-session';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Set EJS as templating engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Configure secure session handling
app.use(session({
  secret: 'haritech-exclusive-secure-session-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Database File Paths
const BOOKINGS_DB = path.join(__dirname, 'database', 'bookings.json');
const INQUIRIES_DB = path.join(__dirname, 'database', 'inquiries.json');
const SETTINGS_DB = path.join(__dirname, 'database', 'settings.json');

// Helper functions for reading/writing JSON
async function readData(filePath) {
  try {
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data || '[]');
  } catch (err) {
    return [];
  }
}

async function writeData(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// Load configurations on startup
let settings = {};
try {
  const settingsData = await fs.readFile(SETTINGS_DB, 'utf-8');
  settings = JSON.parse(settingsData);
} catch (err) {
  console.error("Error reading settings.json on startup, using empty defaults", err);
}

// Guarantee default admin credentials
if (!settings.admin) {
  settings.admin = {
    username: "admin",
    password: "haritech2026"
  };
  await fs.writeFile(SETTINGS_DB, JSON.stringify(settings, null, 2), 'utf-8');
}

// Global settings and session middleware so EJS templates can access them directly
app.use((req, res, next) => {
  res.locals.settings = settings;
  res.locals.session = req.session;
  next();
});

// Multer File Upload Settings for Custom Logos
const storage = multer.diskStorage({
  destination: async function (req, file, cb) {
    const uploadDir = path.join(__dirname, 'public', 'images');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (e) {}
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'logo-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // Max 2MB
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif|svg|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only images (.png, .jpg, .jpeg, .gif, .svg, .webp) are allowed!"));
  }
});

// Authentication Middleware
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  res.redirect('/admin/login');
}

// Simulated Email Helper
async function sendSimulatedEmail(to, subject, htmlContent, filenamePrefix) {
  try {
    const emailDir = path.join(__dirname, 'database', 'simulated_emails');
    await fs.mkdir(emailDir, { recursive: true });
    const sanitizeTitle = filenamePrefix.replace(/[^a-z0-9_-]/gi, '_').toLowerCase();
    const filename = `${sanitizeTitle}-${Date.now()}.html`;
    const fullPath = path.join(emailDir, filename);
    
    const emailTemplate = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${subject}</title>
  <style>
    body { font-family: 'Outfit', sans-serif; background: #090d16; color: #e2e8f0; margin: 0; padding: 40px; }
    .email-container { max-width: 600px; margin: 0 auto; background: #111827; border: 1px solid #1f2937; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
    .email-header { background: linear-gradient(135deg, #00f0ff, #ff9f1c); padding: 30px 40px; text-align: center; }
    .email-header h1 { margin: 0; font-size: 1.8rem; color: #000; font-weight: 800; }
    .email-body { padding: 40px; line-height: 1.6; color: #cbd5e1; }
    .email-body p { margin-top: 0; margin-bottom: 16px; }
    .email-footer { background: #0f172a; padding: 20px; text-align: center; font-size: 0.8rem; color: #64748b; border-top: 1px solid #1e293b; }
    .btn { display: inline-block; padding: 12px 24px; background: #00f0ff; color: #090d16; text-decoration: none; border-radius: 6px; font-weight: 700; margin-top: 20px; }
    .detail-card { background: #1f2937; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #374151; }
    .detail-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem; }
    .detail-label { color: #9ca3af; font-weight: 600; }
    .detail-val { color: #f3f4f6; font-weight: 700; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <h1 style="color: #090d16;">${settings.general ? settings.general.businessName : 'HARITECH'}</h1>
    </div>
    <div class="email-body">
      ${htmlContent}
    </div>
    <div class="email-footer">
      &copy; 2026 ${settings.general ? settings.general.businessName : 'HARITECH'}. All rights reserved.<br>
      ${settings.general ? settings.general.contactAddress : ''} | ${settings.general ? settings.general.contactPhone : ''}
    </div>
  </div>
</body>
</html>`;
    
    await fs.writeFile(fullPath, emailTemplate, 'utf-8');
    console.log(`[Email Simulation] Written to ${fullPath}`);
  } catch (err) {
    console.error("Failed to write simulated email:", err);
  }
}

// Available Consultation Time Slots
const STANDARD_SLOTS = [
  '09:00 AM', '10:00 AM', '11:00 AM', 
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'
];

// ================= PAGES ROUTES =================

// Home Page
app.get('/', async (req, res) => {
  res.render('index', { 
    title: 'Haritech Exclusive Services | Smart Tech, Smart Living'
  });
});

// Dynamic Services Categories Page
app.get('/services/:category', async (req, res) => {
  const categoryId = req.params.category;
  const categoryData = settings.services ? settings.services[categoryId] : null;
  
  if (!categoryData) {
    return res.status(404).render('404', { title: 'Category Not Found' });
  }

  res.render('services', { 
    title: `${categoryData.title} | Haritech`,
    category: categoryData,
    categoryId: categoryId
  });
});

// Personal Consultation Page
app.get('/consult', async (req, res) => {
  res.render('consult', { 
    title: 'Expert Consultation & Training Hub | Haritech',
    slots: STANDARD_SLOTS 
  });
});

// Client Booking List Dashboard
app.get('/bookings', async (req, res) => {
  const bookings = await readData(BOOKINGS_DB);
  res.render('bookings', { 
    title: 'Manage Your Bookings | Haritech',
    bookings: bookings 
  });
});

// General Contact Page
app.get('/contact', async (req, res) => {
  res.render('contact', { title: 'Contact Haritech | Support & Cyber Cafe Portal' });
});

// Admin Authentication: Login GET
app.get('/admin/login', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.redirect('/admin');
  }
  res.render('admin-login', { title: 'Admin Login | Haritech', error: null });
});

// Admin Authentication: Login POST
app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === settings.admin.username && password === settings.admin.password) {
    req.session.isAdmin = true;
    req.session.username = username;
    return res.redirect('/admin');
  }
  res.render('admin-login', { title: 'Admin Login | Haritech', error: 'Invalid username or password.' });
});

// Admin Authentication: Logout GET
app.get('/admin/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/admin/login');
  });
});

// Admin Dashboard Control Panel
app.get('/admin', requireAdmin, async (req, res) => {
  const inquiries = await readData(INQUIRIES_DB);
  res.render('admin-dash', {
    title: 'Admin Control Center | Haritech',
    inquiries: inquiries
  });
});

// Save Admin Settings Endpoint
app.post('/admin/settings/save', requireAdmin, async (req, res) => {
  try {
    const payload = req.body;
    
    if (payload.general) {
      settings.general = { ...settings.general, ...payload.general };
    }
    if (payload.consultant) {
      settings.consultant = { ...settings.consultant, ...payload.consultant };
    }
    if (payload.services) {
      for (const catId in payload.services) {
        if (settings.services[catId]) {
          settings.services[catId] = {
            ...settings.services[catId],
            ...payload.services[catId]
          };
        }
      }
    }
    if (payload.courses) {
      settings.courses = payload.courses;
    }
    if (payload.admin) {
      settings.admin = { ...settings.admin, ...payload.admin };
    }

    // Save changes back to file
    await fs.writeFile(SETTINGS_DB, JSON.stringify(settings, null, 2), 'utf-8');
    res.json({ success: true });
  } catch (err) {
    console.error('Error saving settings:', err);
    res.status(500).json({ success: false, error: 'Failed to write updated settings data.' });
  }
});

// Logo Image File Upload Endpoint
app.post('/admin/logo/upload', requireAdmin, upload.single('logoFile'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image file was received.' });
    }
    // Return relative path for site utilization
    const logoPath = '/images/' + req.file.filename;
    res.json({ success: true, logoPath: logoPath });
  } catch (err) {
    console.error('Logo upload error:', err);
    res.status(500).json({ success: false, error: err.message || 'Logo upload failed.' });
  }
});

// ================= API ENDPOINTS =================

// Check Available Slots for a given Date
app.get('/api/slots', async (req, res) => {
  const { date } = req.query;
  if (!date) {
    return res.status(400).json({ error: 'Date parameter is required (YYYY-MM-DD)' });
  }

  const bookings = await readData(BOOKINGS_DB);
  
  // Filter bookings for that date
  const bookedSlots = bookings
    .filter(b => b.date === date && b.status !== 'cancelled')
    .map(b => b.time);

  // Map all slots with a booked status flag
  const slotsStatus = STANDARD_SLOTS.map(slot => ({
    time: slot,
    available: !bookedSlots.includes(slot)
  }));

  res.json({ slots: slotsStatus });
});

// Create a new Booking
app.post('/api/book', async (req, res) => {
  const { name, email, phone, category, date, time, notes } = req.body;

  if (!name || !email || !phone || !category || !date || !time) {
    return res.status(400).json({ error: 'All fields (except notes) are required.' });
  }

  const bookings = await readData(BOOKINGS_DB);

  // Check if slot is already booked for that date
  const isConflict = bookings.some(b => b.date === date && b.time === time && b.status !== 'cancelled');
  if (isConflict) {
    return res.status(400).json({ error: 'This time slot has already been reserved.' });
  }

  const newBooking = {
    id: 'HB-' + Math.floor(100000 + Math.random() * 900000), // Random 6 digit ID
    name,
    email,
    phone,
    category,
    date,
    time,
    notes: notes || '',
    status: 'confirmed',
    createdAt: new Date().toISOString()
  };

  bookings.push(newBooking);
  await writeData(BOOKINGS_DB, bookings);

  // Dispatch simulated emails
  const clientHtml = `<p>Hello ${name},</p>
<p>Thank you for scheduling a consultation with <strong>${settings.consultant.name}</strong>. Your session has been successfully booked.</p>
<div class="detail-card">
  <div class="detail-row"><span class="detail-label">Booking ID:</span><span class="detail-val">${newBooking.id}</span></div>
  <div class="detail-row"><span class="detail-label">Category:</span><span class="detail-val">${category}</span></div>
  <div class="detail-row"><span class="detail-label">Scheduled Date:</span><span class="detail-val">${date}</span></div>
  <div class="detail-row"><span class="detail-label">Time Slot:</span><span class="detail-val">${time}</span></div>
</div>
<p>If you need to review or cancel your scheduled session, please check the booking lookup page.</p>
<a href="http://localhost:3000/bookings" class="btn">View Bookings Dashboard</a>`;

  const adminHtml = `<p>Hello Admin,</p>
<p>A new consultation has been booked on the portal.</p>
<div class="detail-card">
  <div class="detail-row"><span class="detail-label">Client Name:</span><span class="detail-val">${name}</span></div>
  <div class="detail-row"><span class="detail-label">Client Email:</span><span class="detail-val">${email}</span></div>
  <div class="detail-row"><span class="detail-label">Client Phone:</span><span class="detail-val">${phone}</span></div>
  <div class="detail-row"><span class="detail-label">Topic:</span><span class="detail-val">${category}</span></div>
  <div class="detail-row"><span class="detail-label">Schedule:</span><span class="detail-val">${date} at ${time}</span></div>
  <div class="detail-row"><span class="detail-label">Client Notes:</span><span class="detail-val">${notes || 'None'}</span></div>
</div>
<a href="http://localhost:3000/admin" class="btn">Open Admin Control Center</a>`;

  await sendSimulatedEmail(email, `Consultation Confirmed: ${newBooking.id}`, clientHtml, `client-booking-confirm-${newBooking.id}`);
  await sendSimulatedEmail(settings.general.contactEmail, `New Booking Alert: ${newBooking.id}`, adminHtml, `admin-new-booking-${newBooking.id}`);

  res.status(201).json({ 
    success: true, 
    message: 'Booking created successfully.', 
    booking: newBooking 
  });
});

// Cancel Booking
app.post('/api/cancel-booking', async (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Booking ID is required' });
  }

  const bookings = await readData(BOOKINGS_DB);
  const bookingIndex = bookings.findIndex(b => b.id === id);

  if (bookingIndex === -1) {
    return res.status(404).json({ error: 'Booking not found' });
  }

  // Update status to cancelled
  bookings[bookingIndex].status = 'cancelled';
  await writeData(BOOKINGS_DB, bookings);

  const cancelledBooking = bookings[bookingIndex];

  // Dispatch cancellation emails
  const cancelHtml = `<p>Hello ${cancelledBooking.name},</p>
<p>Your appointment has been successfully <strong>cancelled</strong> as requested.</p>
<div class="detail-card">
  <div class="detail-row"><span class="detail-label">Booking Reference:</span><span class="detail-val">${cancelledBooking.id}</span></div>
  <div class="detail-row"><span class="detail-label">Session Topic:</span><span class="detail-val">${cancelledBooking.category}</span></div>
  <div class="detail-row"><span class="detail-label">Scheduled Date:</span><span class="detail-val">${cancelledBooking.date}</span></div>
  <div class="detail-row"><span class="detail-label">Time Slot:</span><span class="detail-val">${cancelledBooking.time}</span></div>
  <div class="detail-row"><span class="detail-label">Status:</span><span class="detail-val" style="color: #ef4444;">Cancelled</span></div>
</div>
<p>If you'd like to schedule another slot, please select a new date on the calendar.</p>
<a href="http://localhost:3000/consult" class="btn">Schedule New Session</a>`;

  const adminCancelHtml = `<p>Hello Admin,</p>
<p>The appointment <strong>${cancelledBooking.id}</strong> has been cancelled by the client.</p>
<div class="detail-card">
  <div class="detail-row"><span class="detail-label">Client Name:</span><span class="detail-val">${cancelledBooking.name}</span></div>
  <div class="detail-row"><span class="detail-label">Date & Time:</span><span class="detail-val">${cancelledBooking.date} @ ${cancelledBooking.time}</span></div>
</div>`;

  await sendSimulatedEmail(cancelledBooking.email, `Appointment Cancelled: ${cancelledBooking.id}`, cancelHtml, `client-booking-cancel-${cancelledBooking.id}`);
  await sendSimulatedEmail(settings.general.contactEmail, `Appointment Cancelled: ${cancelledBooking.id}`, adminCancelHtml, `admin-booking-cancel-${cancelledBooking.id}`);

  res.json({ success: true, message: 'Booking successfully cancelled.' });
});

// Post general Contact Inquiry
app.post('/api/inquire', async (req, res) => {
  const { name, email, subject, service, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'Required fields are missing.' });
  }

  const inquiries = await readData(INQUIRIES_DB);
  const newInquiry = {
    id: 'HI-' + Math.floor(100000 + Math.random() * 900000),
    name,
    email,
    subject,
    service: service || 'General Inquiry',
    message,
    createdAt: new Date().toISOString()
  };

  inquiries.push(newInquiry);
  await writeData(INQUIRIES_DB, inquiries);

  // Dispatch inquiry logs
  const clientInquiryHtml = `<p>Hello ${name},</p>
<p>Thank you for contacting Haritech Exclusive Services. Your inquiry has been received at our support desk.</p>
<div class="detail-card">
  <div class="detail-row"><span class="detail-label">Department:</span><span class="detail-val">${service}</span></div>
  <div class="detail-row"><span class="detail-label">Subject:</span><span class="detail-val">${subject}</span></div>
  <div class="detail-row"><span class="detail-label">Message Details:</span><span class="detail-val">${message}</span></div>
</div>
<p>A Haritech support agent will contact you via email or phone within 24 working hours.</p>`;

  const adminInquiryHtml = `<p>Hello Admin,</p>
<p>A new customer inquiry has been received from the web portal.</p>
<div class="detail-card">
  <div class="detail-row"><span class="detail-label">From:</span><span class="detail-val">${name} (${email})</span></div>
  <div class="detail-row"><span class="detail-label">Department:</span><span class="detail-val">${service}</span></div>
  <div class="detail-row"><span class="detail-label">Subject:</span><span class="detail-val">${subject}</span></div>
  <div class="detail-row"><span class="detail-label">Message:</span><span class="detail-val">${message}</span></div>
</div>
<a href="http://localhost:3000/admin" class="btn">Open Inquiries Inbox</a>`;

  await sendSimulatedEmail(email, `Haritech Support Request: ${subject}`, clientInquiryHtml, `client-inquiry-${newInquiry.id}`);
  await sendSimulatedEmail(settings.general.contactEmail, `New Inquiry Alert: ${subject}`, adminInquiryHtml, `admin-inquiry-alert-${newInquiry.id}`);

  res.json({ success: true, message: 'Thank you. Your inquiry has been received!' });
});

// Custom 404 handler
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page Not Found | Haritech' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
