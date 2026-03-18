const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const cron = require('node-cron');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const twilio = require('twilio');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const FINE_PER_DAY = parseInt(process.env.FINE_PER_DAY) || 5;

// Twilio WhatsApp setup
const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const WHATSAPP_FROM = process.env.WHATSAPP_FROM_NUMBER;

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Email notification functions using Nodemailer
const nodemailer = require('nodemailer');

// Create email transporter
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendEmailNotification(toEmail, subject, message) {
  try {
    console.log('Sending email notification...');
    console.log('To email:', toEmail);
    console.log('Subject:', subject);
    
    // Verify transporter connection first
    await transporter.verify();
    console.log('Email transporter verified');
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: toEmail,
      subject: subject,
      html: message
    };
    
    const result = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully! Message ID: ${result.messageId}`);
  } catch (error) {
    console.error('Error sending email:', error);
    console.log('Email configuration check:');
    console.log('- EMAIL_USER:', process.env.EMAIL_USER ? 'Set' : 'Not set');
    console.log('- EMAIL_PASS:', process.env.EMAIL_PASS ? 'Set' : 'Not set');
    
    // Try alternative configuration as fallback
    try {
      console.log('Trying alternative email configuration...');
      const fallbackTransporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });
      
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: toEmail,
        subject: subject,
        html: message
      };
      
      const result = await fallbackTransporter.sendMail(mailOptions);
      console.log(`Fallback email sent successfully! Message ID: ${result.messageId}`);
    } catch (fallbackError) {
      console.error('Fallback email also failed:', fallbackError.message);
    }
  }
}

async function sendBookRequestNotificationToLibrarians(studentName, bookTitle) {
  try {
    // Get all approved librarians and admins
    const librarians = await User.find({ 
      role: { $in: ['librarian', 'admin'] }, 
      status: 'approved' 
    });
    
    if (librarians.length === 0) {
      console.log('No librarians found to notify');
      return;
    }
    
    const message = `
      <div style="font-family: system-ui, sans-serif, Arial; font-size: 12px">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #007bff;">
          <h2 style="color: #007bff; margin: 0 0 15px 0;">📚 New Book Request</h2>
          <div style="background-color: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
            <p style="margin: 0 0 10px 0; color: #333;">
              <strong style="color: #007bff;">Student:</strong> ${studentName}
            </p>
            <p style="margin: 0 0 10px 0; color: #333;">
              <strong style="color: #007bff;">Book Requested:</strong> ${bookTitle}
            </p>
            <p style="margin: 0; color: #666; font-size: 11px;">
              <strong>Request Time:</strong> ${new Date().toLocaleString()}
            </p>
          </div>
          <div style="background-color: #fff3cd; padding: 12px; border-radius: 6px; border-left: 3px solid #ffc107;">
            <p style="margin: 0; color: #856404; font-size: 11px;">
              <strong>Action Required:</strong> Please review this request in your librarian dashboard and approve or reject it.
            </p>
          </div>
        </div>
        <div style="margin-top: 20px; padding: 15px; background-color: #f8f9fa; border-radius: 6px; text-align: center;">
          <p style="margin: 0; color: #666; font-size: 10px;">
            This is an automated notification from the Digital Library System.
          </p>
        </div>
      </div>
    `;
    
    // Send email to all librarians
    const librarianEmails = librarians.map(librarian => librarian.email);
    console.log(`Sending book request notification to librarians: ${librarianEmails.join(', ')}`);
    
    for (const librarian of librarians) {
      await sendEmailNotification(
        librarian.email, 
        `New Book Request: ${bookTitle} - Digital Library`, 
        message
      );
    }
    
    console.log(`✅ Book request notification sent to ${librarians.length} librarian(s)`);
  } catch (error) {
    console.error('Error sending book request notification to librarians:', error);
  }
}

async function sendBookIssueEmail(user, book, dueDate) {
  const message = `
    <div style="font-family: system-ui, sans-serif, Arial; font-size: 12px">
      <div>📚 Book Approved and Issued! Great news! Your book request has been approved. Here are your book details:</div>
      <div
        style="
          margin-top: 20px;
          padding: 15px 0;
          border-width: 1px 0;
          border-style: dashed;
          border-color: lightgrey;
        "
      >
        <table role="presentation">
          <tr>
            <td style="vertical-align: top">
              <div
                style="
                  padding: 6px 10px;
                  margin: 0 10px;
                  background-color: #e8f5e8;
                  border-radius: 5px;
                  font-size: 26px;
                "
                role="img"
              >
                ✅
              </div>
            </td>
            <td style="vertical-align: top">
              <div style="color: #2c3e50; font-size: 16px">
                <strong>${user.name}</strong>
              </div>
              <div style="color: #cccccc; font-size: 13px">${new Date().toLocaleString()}</div>
              <p style="font-size: 16px">Book Name: <strong>${book.title}</strong></p>
              <p style="font-size: 14px; color: #666;">Author: <strong>${book.author}</strong></p>
              <p style="font-size: 14px; color: #666;">Date of Issue: <strong>${new Date().toLocaleDateString()}</strong></p>
              <p style="font-size: 14px; color: #e74c3c;">Due Date: <strong>${dueDate.toLocaleDateString()}</strong></p>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
  
  await sendEmailNotification(user.email, 'Book Approved - Digital Library', message);
}

async function sendDueDateReminderEmail(user, book, dueDate, daysRemaining) {
  const message = `
    <div style="font-family: system-ui, sans-serif, Arial; font-size: 12px">
      <div>⏰ Due Date Reminder! A friendly reminder about your borrowed book. Kindly return soon to avoid late fees.</div>
      <div
        style="
          margin-top: 20px;
          padding: 15px 0;
          border-width: 1px 0;
          border-style: dashed;
          border-color: lightgrey;
        "
      >
        <table role="presentation">
          <tr>
            <td style="vertical-align: top">
              <div
                style="
                  padding: 6px 10px;
                  margin: 0 10px;
                  background-color: #fff3cd;
                  border-radius: 5px;
                  font-size: 26px;
                "
                role="img"
              >
                ⏰
              </div>
            </td>
            <td style="vertical-align: top">
              <div style="color: #2c3e50; font-size: 16px">
                <strong>${user.name}</strong>
              </div>
              <div style="color: #cccccc; font-size: 13px">${new Date().toLocaleString()}</div>
              <p style="font-size: 16px">Book: <strong>${book.title}</strong> by ${book.author}</p>
              <p style="font-size: 14px; color: #666;">Due Date: <strong style="color: #f39c12;">${dueDate.toLocaleDateString()}</strong></p>
              <p style="font-size: 14px; color: #e74c3c;"><strong>Days Remaining: ${daysRemaining}</strong></p>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
  
  await sendEmailNotification(user.email, 'Book Due Date Reminder - Digital Library', message);
}

async function sendOverdueEmail(user, book, dueDate, fine) {
  const message = `
    <div style="font-family: system-ui, sans-serif, Arial; font-size: 12px">
      <div>🚨 Book Overdue Notification! Urgent notice about your overdue book. Kindly return immediately and pay the fine.</div>
      <div
        style="
          margin-top: 20px;
          padding: 15px 0;
          border-width: 1px 0;
          border-style: dashed;
          border-color: lightgrey;
        "
      >
        <table role="presentation">
          <tr>
            <td style="vertical-align: top">
              <div
                style="
                  padding: 6px 10px;
                  margin: 0 10px;
                  background-color: #f8d7da;
                  border-radius: 5px;
                  font-size: 26px;
                "
                role="img"
              >
                🚨
              </div>
            </td>
            <td style="vertical-align: top">
              <div style="color: #2c3e50; font-size: 16px">
                <strong>${user.name}</strong>
              </div>
              <div style="color: #cccccc; font-size: 13px">${new Date().toLocaleString()}</div>
              <p style="font-size: 16px">Overdue Book: <strong>${book.title}</strong> by ${book.author}</p>
              <p style="font-size: 14px; color: #666;">Due Date: <strong style="color: #e74c3c;">${dueDate.toLocaleDateString()}</strong></p>
              <p style="font-size: 14px; color: #e74c3c;"><strong>Fine: $${fine}</strong></p>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
  
  await sendEmailNotification(user.email, 'Book Overdue - Digital Library', message);
}

// Demo Fine Calculation System
const fineIntervals = new Map(); // Store intervals for each transaction

// Start fine calculation for a transaction
const startFineCalculation = (transactionId) => {
  // Clear any existing interval for this transaction
  if (fineIntervals.has(transactionId)) {
    clearInterval(fineIntervals.get(transactionId));
  }

  let fineAmount = 0;
  let alertCount = 0;

  // Get transaction details for email alerts
  Transaction.findById(transactionId).populate('userId bookId').then(transaction => {
    if (!transaction) return;

    // Send initial alert after 15 seconds (15s before first fine at 30s)
    setTimeout(() => {
      console.log(`🚨 ALERT: Transaction ${transactionId} - 15 seconds until due date! Return the book soon to avoid fines.`);
      
      // Send email alert
      const alertMessage = `
        <div style="font-family: system-ui, sans-serif, Arial; font-size: 12px">
          <div>⏰ Due Date Alert! Your book is due in 15 seconds. Please return it soon to avoid fines.</div>
          <div
            style="
              margin-top: 20px;
              padding: 15px 0;
              border-width: 1px 0;
              border-style: dashed;
              border-color: lightgrey;
            "
          >
            <table role="presentation">
              <tr>
                <td style="vertical-align: top">
                  <div
                    style="
                      padding: 6px 10px;
                      margin: 0 10px;
                      background-color: #fff3cd;
                      border-radius: 5px;
                      font-size: 26px;
                    "
                    role="img"
                  >
                    ⏰
                  </div>
                </td>
                <td style="vertical-align: top">
                  <div style="color: #856404; font-size: 16px">
                    <strong>${transaction.userId.name}</strong>
                  </div>
                  <div style="color: #cccccc; font-size: 13px">${new Date().toLocaleString()}</div>
                  <p style="font-size: 16px">Book Name: <strong>${transaction.bookId.title}</strong></p>
                  <p style="font-size: 14px; color: #666;">Due Date: <strong>${transaction.dueDate.toLocaleString()}</strong></p>
                  <p style="font-size: 14px; color: #856404;"><strong>⚠️ Due in 15 seconds!</strong></p>
                </td>
              </tr>
            </table>
          </div>
        </div>
      `;
      
      sendEmailNotification(transaction.userId.email, 'Due Date Alert - Digital Library', alertMessage);
    }, 15000);

    // Start fine calculation every 30 seconds, with alerts 15 seconds before each
    const fineInterval = setInterval(() => {
      // First, increase the fine
      fineAmount += 5; // Add 5 units of fine every 30 seconds
      alertCount++;

      console.log(`💰 FINE UPDATE: Transaction ${transactionId} - Fine: ${fineAmount} (Fine #${alertCount})`);
      
      // Update the transaction in database
      Transaction.findByIdAndUpdate(transactionId, { fine: fineAmount })
        .then(() => {
          console.log(`✅ Fine updated in database for transaction ${transactionId}`);
        })
        .catch(err => {
          console.error(`❌ Error updating fine for transaction ${transactionId}:`, err);
        });

      // Send fine notification email
      const fineMessage = `
        <div style="font-family: system-ui, sans-serif, Arial; font-size: 12px">
          <div>� Fine Applied! A fine has been added to your account for overdue book.</div>
          <div
            style="
              margin-top: 20px;
              padding: 15px 0;
              border-width: 1px 0;
              border-style: dashed;
              border-color: lightgrey;
            "
          >
            <table role="presentation">
              <tr>
                <td style="vertical-align: top">
                  <div
                    style="
                      padding: 6px 10px;
                      margin: 0 10px;
                      background-color: #f8d7da;
                      border-radius: 5px;
                      font-size: 26px;
                    "
                    role="img"
                  >
                    💰
                  </div>
                </td>
                <td style="vertical-align: top">
                  <div style="color: #721c24; font-size: 16px">
                    <strong>${transaction.userId.name}</strong>
                  </div>
                  <div style="color: #cccccc; font-size: 13px">${new Date().toLocaleString()}</div>
                  <p style="font-size: 16px">Book Name: <strong>${transaction.bookId.title}</strong></p>
                  <p style="font-size: 14px; color: #666;">Fine Applied: <strong>$5</strong></p>
                  <p style="font-size: 14px; color: #dc3545;">Total Fine: <strong>$${fineAmount}</strong></p>
                </td>
              </tr>
            </table>
          </div>
        </div>
      `;
      
      sendEmailNotification(transaction.userId.email, 'Fine Applied - Digital Library', fineMessage);

      // Schedule alert 15 seconds before next fine
      setTimeout(() => {
        console.log(`🚨 ALERT: Transaction ${transactionId} - 15 seconds until next fine! Return the book now to avoid additional charges.`);
        
        const nextAlertMessage = `
          <div style="font-family: system-ui, sans-serif, Arial; font-size: 12px">
            <div>⚠️ Fine Alert! Another fine will be applied in 15 seconds. Return the book now to avoid additional charges.</div>
            <div
              style="
                margin-top: 20px;
                padding: 15px 0;
                border-width: 1px 0;
                border-style: dashed;
                border-color: lightgrey;
              "
            >
              <table role="presentation">
                <tr>
                  <td style="vertical-align: top">
                    <div
                      style="
                        padding: 6px 10px;
                        margin: 0 10px;
                        background-color: #fff3cd;
                        border-radius: 5px;
                        font-size: 26px;
                      "
                      role="img"
                    >
                      ⚠️
                    </div>
                  </td>
                  <td style="vertical-align: top">
                    <div style="color: #856404; font-size: 16px">
                      <strong>${transaction.userId.name}</strong>
                    </div>
                    <div style="color: #cccccc; font-size: 13px">${new Date().toLocaleString()}</div>
                    <p style="font-size: 16px">Book Name: <strong>${transaction.bookId.title}</strong></p>
                    <p style="font-size: 14px; color: #666;">Current Fine: <strong>$${fineAmount}</strong></p>
                    <p style="font-size: 14px; color: #856404;"><strong>⚠️ Next fine in 15 seconds!</strong></p>
                  </td>
                </tr>
              </table>
            </div>
          </div>
        `;
        
        sendEmailNotification(transaction.userId.email, 'Upcoming Fine Alert - Digital Library', nextAlertMessage);
      }, 15000);

    }, 30000); // Every 30 seconds

    fineIntervals.set(transactionId, fineInterval);
  }).catch(err => {
    console.error('Error fetching transaction for fine calculation:', err);
  });
};

// Stop fine calculation for a transaction
const stopFineCalculation = (transactionId) => {
  if (fineIntervals.has(transactionId)) {
    clearInterval(fineIntervals.get(transactionId));
    fineIntervals.delete(transactionId);
    console.log(`🛑 Fine calculation stopped for transaction ${transactionId}`);
  }
};

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => {
  console.log('Connected to MongoDB');
  initializeDefaultAdmin();
}).catch(err => console.error('MongoDB connection error:', err));

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'librarian', 'student'], required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  fineBalance: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, required: true },
  category: { type: String, required: true },
  totalCopies: { type: Number, required: true, default: 1 },
  availableCopies: { type: Number, required: true, default: 1 },
  isbn: { type: String, unique: true },
  description: { type: String },
  image: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

bookSchema.index({ title: 'text', author: 'text', category: 'text' });

const transactionSchema = new mongoose.Schema({
  bookId: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  issueDate: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  returnDate: { type: Date },
  fine: { type: Number, default: 0 },
  status: { type: String, enum: ['requested', 'issued', 'returned'], default: 'requested' }
});

const reservationSchema = new mongoose.Schema({
  bookId: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  queue: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Book = mongoose.model('Book', bookSchema);
const Transaction = mongoose.model('Transaction', transactionSchema);
const Reservation = mongoose.model('Reservation', reservationSchema);

async function initializeDefaultAdmin() {
  try {
    const existingAdmin = await User.findOne({ email: process.env.DEFAULT_ADMIN_EMAIL });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(process.env.DEFAULT_ADMIN_PASSWORD, 12);
      const admin = new User({
        name: 'System Administrator',
        email: process.env.DEFAULT_ADMIN_EMAIL,
        password: hashedPassword,
        role: 'admin',
        status: 'approved'
      });
      await admin.save();
      console.log('Default admin created successfully');
    }
  } catch (error) {
    console.error('Error creating default admin:', error);
  }
}

const authenticateUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    if (user.status !== 'approved') {
      return res.status(401).json({ message: 'Account not approved' });
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

const checkRole = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    next();
  };
};

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role,
      status: 'pending'
    });

    await user.save();
    res.status(201).json({ message: 'Registration successful. Pending admin approval.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/login', authenticateUser, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      status: req.user.status
    }
  });
});

app.get('/api/users', async (req, res) => {
  try {
    const { email, password } = req.query;
    const admin = await User.findOne({ email, role: 'admin', status: 'approved' });
    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.put('/api/approve-user/:id', async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await User.findOne({ email, role: 'admin', status: 'approved' });
    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { status, role } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status, role },
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/add-book', async (req, res) => {
  try {
    const { email, password, title, author, category, totalCopies, isbn, description } = req.body;
    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    const book = new Book({
      title,
      author,
      category,
      totalCopies,
      availableCopies: totalCopies,
      isbn,
      description
    });

    await book.save();
    res.status(201).json(book);
  } catch (error) {
    console.error('Error adding book:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.get('/api/search-books', async (req, res) => {
  try {
    const { query, category } = req.query;
    let searchQuery = {};

    if (query) {
      searchQuery.$text = { $search: query };
    }

    if (category) {
      searchQuery.category = category;
    }

    const books = await Book.find(searchQuery);
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.put('/api/book/:id', async (req, res) => {
  try {
    const { email, password, title, author, category, totalCopies, isbn, description, image } = req.body;
    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    // Update book fields
    book.title = title;
    book.author = author;
    book.category = category;
    book.totalCopies = totalCopies;
    book.isbn = isbn;
    book.description = description;
    book.image = image;

    // Adjust available copies if total copies changed
    if (totalCopies < book.availableCopies) {
      book.availableCopies = totalCopies;
    }

    await book.save();
    res.json({ message: 'Book updated successfully', book });
  } catch (error) {
    console.error('Error updating book:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.delete('/api/book/:id', async (req, res) => {
  try {
    const { email, password } = req.body;
    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    await Book.findByIdAndDelete(req.params.id);
    res.json({ message: 'Book deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Contact form endpoint
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    
    // Validate required fields
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email address' });
    }
    
    const contactMessage = `
      <div style="font-family: system-ui, sans-serif, Arial; font-size: 14px; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f8f9fa; padding: 30px; border-radius: 10px; border: 1px solid #e9ecef;">
          <div style="text-align: center; margin-bottom: 30px;">
            <div style="display: inline-flex; align-items: center; justify-content: center; width: 60px; height: 60px; background-color: #007bff; border-radius: 50%; margin-bottom: 15px;">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 8l7.89 5.26a2 2 0 002.22.32L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                <path d="M3 13h18M7 13h10"/>
              </svg>
            </div>
            <h1 style="color: #333; margin: 0; font-size: 24px; font-weight: 600;">New Contact Message</h1>
          </div>
          
          <div style="background-color: white; padding: 25px; border-radius: 8px; margin-bottom: 20px;">
            <div style="border-left: 4px solid #007bff; padding-left: 20px; margin-bottom: 20px;">
              <h2 style="color: #333; margin: 0 0 10px 0; font-size: 18px;">Message Details:</h2>
              
              <div style="margin-bottom: 15px;">
                <p style="color: #666; margin: 0 0 5px 0; font-weight: 600;">From:</p>
                <p style="color: #333; margin: 0; font-size: 16px;">${name} &lt;${email}&gt;</p>
              </div>
              
              <div style="margin-bottom: 15px;">
                <p style="color: #666; margin: 0 0 5px 0; font-weight: 600;">Subject:</p>
                <p style="color: #333; margin: 0; font-size: 16px; padding: 10px; background-color: #f8f9fa; border-radius: 5px;">${subject}</p>
              </div>
              
              <div>
                <p style="color: #666; margin: 0 0 5px 0; font-weight: 600;">Message:</p>
                <div style="color: #333; margin: 0; line-height: 1.6; white-space: pre-wrap; padding: 15px; background-color: #f8f9fa; border-radius: 5px; border: 1px solid #e9ecef;">${message}</div>
              </div>
            </div>
          </div>
          
          <div style="text-align: center; padding: 20px; background-color: #f8f9fa; border-radius: 0 0 10px 10px;">
            <p style="color: #666; margin: 0; font-size: 12px;">This message was sent from the Digital Library Contact Form</p>
            <p style="color: #666; margin: 5px 0 0 0 0; font-size: 12px;">Received: ${new Date().toLocaleString()}</p>
          </div>
        </div>
      </div>
    `;
    
    // Send email to tamilselvan@gmail.com
    await sendEmailNotification(
      'tamilselvan@gmail.com',
      `Contact Form: ${subject}`,
      contactMessage
    );
    
    console.log('Contact form submission:', { name, email, subject });
    
    res.json({ 
      success: true, 
      message: 'Message sent successfully! We will get back to you soon.' 
    });
    
  } catch (error) {
    console.error('Error sending contact form:', error);
    res.status(500).json({ message: 'Failed to send message. Please try again later.' });
  }
});

app.post('/api/request-book', async (req, res) => {
  try {
    const { email, password, bookId, userId } = req.body;
  
    const user = await User.findOne({ email, status: 'approved' });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (user.role === 'student' && userId !== user._id.toString()) {
      return res.status(403).json({ message: 'Students can only request books for themselves' });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(400).json({ message: 'Book not found' });
    }

    // Check if user already has an active request for this book
    const existingRequest = await Transaction.findOne({
      userId,
      bookId,
      status: 'issued'
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'You already have this book issued' });
    }

    // Create a pending request
    const request = new Transaction({
      bookId,
      userId,
      status: 'requested',
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 30 * 1000) // 30 seconds from now for demo
    });

    await request.save();

    // Get student details for notification
    const student = await User.findById(userId);
    
    // Send notification to all librarians about the new book request
    await sendBookRequestNotificationToLibrarians(student.name, book.title);

    res.status(201).json({ 
      message: 'Book request submitted successfully! Librarian will approve and issue the book.',
      request 
    });
  } catch (error) {
    console.error('Error requesting book:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get book requests endpoint
app.get('/api/book-requests', async (req, res) => {
  try {
    const { email, password } = req.query;
    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const requests = await Transaction.find({ status: 'requested' })
      .populate('bookId', 'title author')
      .populate('userId', 'name email')
      .sort({ issueDate: -1 });

    res.json(requests);
  } catch (error) {
    console.error('Error fetching book requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve book request endpoint
app.post('/api/approve-request', async (req, res) => {
  try {
    const { email, password, requestId } = req.body;
    console.log('Approve request data:', { email, requestId }); // Debug log
    
    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const request = await Transaction.findById(requestId).populate('bookId userId');
    console.log('Found request:', request); // Debug log
    
    if (!request) {
      console.log('Request not found with ID:', requestId);
      return res.status(400).json({ message: 'Request not found' });
    }
    
    if (request.status !== 'requested') {
      console.log('Request status is not "requested":', request.status);
      return res.status(400).json({ message: 'Invalid request status' });
    }

    const book = await Book.findById(request.bookId._id);
    console.log('Book availability:', { bookId: request.bookId._id, availableCopies: book?.availableCopies }); // Debug log
    
    if (!book) {
      console.log('Book not found with ID:', request.bookId._id);
      return res.status(400).json({ message: 'Book not found' });
    }
    
    if (book.availableCopies <= 0) {
      console.log('Book not available, copies:', book.availableCopies);
      return res.status(400).json({ message: 'Book not available' });
    }

    // Update transaction status to issued and set due date to 30 seconds from now
    request.status = 'issued';
    request.dueDate = new Date(Date.now() + 30 * 1000); // 30 seconds from approval time
    await request.save();

    // Update book availability
    book.availableCopies -= 1;
    await book.save();

    // Start demo fine calculation for this transaction
    console.log(`🚀 Starting fine calculation for transaction ${request._id}`);
    startFineCalculation(request._id);

    // Send email notification to student
    await sendBookIssueEmail(request.userId, request.bookId, request.dueDate);

    console.log('Request approved successfully');
    res.json({ message: 'Book request approved and issued successfully', transactionId: request._id });
  } catch (error) {
    console.error('Error approving request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Test email endpoint
app.post('/api/test-email', async (req, res) => {
  try {
    const { toEmail } = req.body;
    
    console.log('Testing email configuration...');
    console.log('EMAIL_USER:', process.env.EMAIL_USER);
    console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? 'Set' : 'Not set');
    
    // Test connection
    await transporter.verify();
    console.log('✅ Email transporter connection successful');
    
    // Send test email
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: toEmail || process.env.EMAIL_USER,
      subject: 'Test Email - Digital Library',
      html: `
        <div style="font-family: Arial, sans-serif;">
          <h2>Test Email Successful!</h2>
          <p>This is a test email from the Digital Library system.</p>
          <p>If you receive this, email notifications are working correctly.</p>
          <p>Sent at: ${new Date().toLocaleString()}</p>
        </div>
      `
    };
    
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Test email sent successfully:', result.messageId);
    
    res.json({ 
      success: true, 
      message: 'Test email sent successfully',
      messageId: result.messageId 
    });
    
  } catch (error) {
    console.error('❌ Email test failed:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      details: 'Check Gmail credentials and network connectivity'
    });
  }
});

// Return book endpoint
app.post('/api/return-book', async (req, res) => {
  try {
    const { email, password, transactionId } = req.body;
    console.log('Return book data:', { email, transactionId });

    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const transaction = await Transaction.findById(transactionId).populate('bookId userId');
    if (!transaction) {
      return res.status(400).json({ message: 'Transaction not found' });
    }

    if (transaction.status !== 'issued') {
      return res.status(400).json({ message: 'Book is not currently issued' });
    }

    // Stop fine calculation for this transaction
    console.log(`🛑 Stopping fine calculation for transaction ${transactionId}`);
    stopFineCalculation(transactionId);

    // Update transaction status to returned
    transaction.status = 'returned';
    transaction.returnDate = new Date();
    await transaction.save();

    // Update book availability
    const book = await Book.findById(transaction.bookId._id);
    if (book) {
      book.availableCopies += 1;
      await book.save();
    }

    // Update user's total fine balance
    const user = await User.findById(transaction.userId._id);
    if (user) {
      user.fineBalance += transaction.fine;
      await user.save();
    }

    console.log(`✅ Book returned successfully. Final fine: ${transaction.fine}`);
    res.json({ 
      message: 'Book returned successfully', 
      fine: transaction.fine,
      totalFineBalance: user?.fineBalance || 0
    });
  } catch (error) {
    console.error('Error returning book:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Reject book request endpoint
app.post('/api/reject-request', async (req, res) => {
  try {
    const { email, password, requestId } = req.body;
    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const request = await Transaction.findById(requestId).populate('bookId userId');
    if (!request || request.status !== 'requested') {
      return res.status(400).json({ message: 'Invalid request' });
    }

    // Delete the request
    await Transaction.findByIdAndDelete(requestId);

    // Send rejection notification (optional)
    // await sendBookRejectionNotification(request.userId, request.bookId);

    res.json({ message: 'Book request rejected successfully' });
  } catch (error) {
    console.error('Error rejecting request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/issue', async (req, res) => {
  try {
    const { email, password, bookId, userId } = req.body;
  
    const user = await User.findOne({ email, status: 'approved' });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (user.role === 'student' && userId !== user._id.toString()) {
      return res.status(403).json({ message: 'Students can only request books for themselves' });
    }

    const book = await Book.findById(bookId);
    if (!book || book.availableCopies <= 0) {
      return res.status(400).json({ message: 'Book not available' });
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    const transaction = new Transaction({
      bookId,
      userId,
      dueDate
    });

    await transaction.save();

    book.availableCopies -= 1;
    await book.save();

    // Send WhatsApp notification to user
    const issueUser = await User.findById(userId);
    await sendBookIssueNotification(issueUser, book, dueDate);

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/return', async (req, res) => {
  try {
    const { email, password, transactionId } = req.body;
    const librarian = await User.findOne({ email, role: { $in: ['admin', 'librarian'] }, status: 'approved' });
    if (!librarian || !(await bcrypt.compare(password, librarian.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const transaction = await Transaction.findById(transactionId);
    if (!transaction || transaction.status === 'returned') {
      return res.status(400).json({ message: 'Invalid transaction' });
    }

    const returnDate = new Date();
    const dueDate = new Date(transaction.dueDate);
    let fine = 0;

    if (returnDate > dueDate) {
      const overdueDays = Math.ceil((returnDate - dueDate) / (1000 * 60 * 60 * 24));
      fine = overdueDays * FINE_PER_DAY;
    }

    transaction.returnDate = returnDate;
    transaction.fine = fine;
    transaction.status = 'returned';
    await transaction.save();

    const book = await Book.findById(transaction.bookId);
    book.availableCopies += 1;
    await book.save();

    // Process reservation queue
    const reservation = await Reservation.findOne({ bookId: transaction.bookId });
    if (reservation && reservation.queue.length > 0) {
      const nextUserId = reservation.queue.shift();
      await reservation.save();
      // Notify next user (implementation depends on notification system)
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/transactions', async (req, res) => {
  try {
    const { email, password } = req.query;
    const user = await User.findOne({ email, status: 'approved' });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    let transactions;
    if (user.role === 'student') {
      transactions = await Transaction.find({ userId: user._id })
        .populate('bookId', 'title author')
        .sort({ issueDate: -1 });
    } else {
      transactions = await Transaction.find({})
        .populate('bookId', 'title author')
        .populate('userId', 'name email')
        .sort({ issueDate: -1 });
    }

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/reserve', async (req, res) => {
  try {
    const { email, password, bookId, userId } = req.body;
    const user = await User.findOne({ email, status: 'approved' });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    let reservation = await Reservation.findOne({ bookId });
    if (!reservation) {
      reservation = new Reservation({ bookId, queue: [] });
    }

    if (reservation.queue.includes(userId)) {
      return res.status(400).json({ message: 'Already in reservation queue' });
    }

    reservation.queue.push(userId);
    await reservation.save();

    res.status(201).json(reservation);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/queue/:bookId', async (req, res) => {
  try {
    const { email, password } = req.query;
    const user = await User.findOne({ email, status: 'approved' });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const reservation = await Reservation.findOne({ bookId: req.params.bookId })
      .populate('queue', 'name email');

    res.json(reservation || { queue: [] });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/ai/recommend', async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const transactions = await Transaction.find({ userId })
      .populate('bookId', 'title author category')
      .sort({ issueDate: -1 })
      .limit(10);

    const readingHistory = transactions.map(t => t.bookId);
    
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `Based on this reading history: ${JSON.stringify(readingHistory)}, 
      recommend 5 books from these categories: Fiction, Science, Technology, History, Arts.
      Format as JSON array with title, author, category, and reason.`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      let recommendations;
      
      try {
        // Clean the response to remove markdown formatting
        const cleanResponse = response.text().replace(/```json\n?|\n?```/g, '').trim();
        recommendations = JSON.parse(cleanResponse);
      } catch (parseError) {
        console.error('AI response parsing error:', parseError);
        console.error('Raw response:', response.text());
        // Return fallback recommendations
        recommendations = [
          { title: "The Great Gatsby", author: "F. Scott Fitzgerald", reason: "Classic American literature", rating: "4.5" },
          { title: "Sapiens", author: "Yuval Noah Harari", reason: "Popular history book", rating: "4.7" }
        ];
      }

      res.json(recommendations);
    } catch (aiError) {
      console.error('AI service error:', aiError);
      // Return fallback recommendations
      const fallbackRecommendations = [
        { title: "The Great Gatsby", author: "F. Scott Fitzgerald", category: "Fiction", reason: "Classic American literature" },
        { title: "Sapiens", author: "Yuval Noah Harari", category: "History", reason: "Popular history book" },
        { title: "The Lean Startup", author: "Eric Ries", category: "Technology", reason: "Business and innovation" },
        { title: "A Brief History of Time", author: "Stephen Hawking", category: "Science", reason: "Popular science" },
        { title: "To Kill a Mockingbird", author: "Harper Lee", category: "Fiction", reason: "Classic literature" }
      ];
      res.json(fallbackRecommendations);
    }
  } catch (error) {
    console.error('Error in recommendations:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, userId } = req.body;
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const user = await User.findById(userId);
    const transactions = await Transaction.find({ userId })
      .populate('bookId', 'title author')
      .sort({ issueDate: -1 })
      .limit(5);

    const context = `User: ${user.name}, Role: ${user.role}, Recent transactions: ${JSON.stringify(transactions)}`;
    
    const prompt = `You are a helpful library assistant. User context: ${context}. 
    User message: ${message}. Provide helpful information about books, due dates, fines, etc.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;

    res.json({ reply: response.text() });
  } catch (error) {
    res.status(500).json({ message: 'AI service error' });
  }
});

app.post('/api/ai/smart-search', async (req, res) => {
  try {
    const { query, userId, userEmail, userPassword } = req.body;
    
    // Authenticate user
    const user = await User.findOne({ email: userEmail, status: 'approved' });
    if (!user || !(await bcrypt.compare(userPassword, user.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Get user's reading history for personalized recommendations
    const transactions = await Transaction.find({ userId })
      .populate('bookId', 'title author category')
      .sort({ issueDate: -1 })
      .limit(10);

    const readingHistory = transactions.map(t => t.bookId);

    // Search for books in library
    const libraryBooks = await Book.find({
      $text: { $search: query }
    }).limit(10);

    // Get AI analysis and recommendations
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    const prompt = `
    User Query: "${query}"
    User Reading History: ${JSON.stringify(readingHistory)}
    Available Books: ${JSON.stringify(libraryBooks)}
    
    Provide a comprehensive response with:
    1. Analysis of the user's query and reading preferences
    2. Online sources where they can find books if not available in library
    
    IMPORTANT: Always include online sources with real, working URLs for digital libraries.
    
    Format as JSON:
    {
      "analysis": "Detailed analysis of the query and user preferences",
      "onlineSources": [
        {
          "title": "Platform name",
          "platform": "Platform description", 
          "description": "What they offer",
          "url": "https://working-url.com"
        }
      ]
    }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let aiResponse;
    
    try {
      // Clean the response to remove markdown formatting
      const cleanResponse = response.text().replace(/```json\n?|\n?```/g, '').trim();
      aiResponse = JSON.parse(cleanResponse);
    } catch (parseError) {
      console.error('AI response parsing error:', parseError);
      console.error('Raw response:', response.text());
      // Use fallback response
      aiResponse = {
        analysis: `Analysis for "${query}" based on available books and reading history.`,
        onlineSources: [
          { title: "Project Gutenberg", platform: "Free eBooks", description: "Thousands of free classic books", url: "https://www.gutenberg.org" },
          { title: "Internet Archive", platform: "Digital Library", description: "Free access to millions of books", url: "https://archive.org" }
        ]
      };
    }

    res.json({
      books: libraryBooks,
      analysis: aiResponse.analysis,
      onlineSources: aiResponse.onlineSources
    });
  } catch (error) {
    console.error('Smart search error:', error);
    // Fallback to basic search
    const searchTerms = query.split(' ').join('|');
    const books = await Book.find({
      $or: [
        { title: { $regex: searchTerms, $options: 'i' } },
        { author: { $regex: searchTerms, $options: 'i' } },
        { category: { $regex: searchTerms, $options: 'i' } }
      ]
    }).limit(10);

    res.json({
      books,
      analysis: `Search results for "${query}". Found ${books.length} books in the library.`,
      onlineSources: [
        { title: "Project Gutenberg", platform: "Free eBooks", description: "Thousands of free classic books", url: "https://www.gutenberg.org" },
        { title: "Internet Archive", platform: "Digital Library", description: "Free access to millions of books", url: "https://archive.org" },
        { title: "Google Books", platform: "Digital Library", description: "Preview and read books online", url: "https://books.google.com" },
        { title: "Open Library", platform: "Digital Library", description: "Open, editable library catalog", url: "https://openlibrary.org" }
      ]
    });
  }
});

app.post('/api/ai/search', async (req, res) => {
  try {
    const { query } = req.body;
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `Convert this natural language search to a MongoDB query: "${query}". 
    Return as JSON with title, author, category keywords for text search.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let searchTerms;
    
    try {
      // Clean the response to remove markdown formatting
      const cleanResponse = response.text().replace(/```json\n?|\n?```/g, '').trim();
      searchTerms = JSON.parse(cleanResponse);
    } catch (parseError) {
      console.error('AI search parsing error:', parseError);
      console.error('Raw response:', response.text());
      // Use fallback search terms
      searchTerms = { title: query, author: query, category: query };
    }

    const books = await Book.find({
      $text: { $search: Object.values(searchTerms).join(' ') }
    });

    res.json(books);
  } catch (error) {
    res.status(500).json({ message: 'AI service error' });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const { email, password } = req.query;
    const user = await User.findOne({ email, status: 'approved' });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const totalBooks = await Book.countDocuments();
    const totalUsers = await User.countDocuments({ status: 'approved' });
    const issuedBooks = await Transaction.countDocuments({ status: 'issued' });
    const overdueBooks = await Transaction.countDocuments({
      status: 'issued',
      dueDate: { $lt: new Date() }
    });

    res.json({
      totalBooks,
      totalUsers,
      issuedBooks,
      overdueBooks
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

cron.schedule('0 0 * * *', async () => {
  console.log('Running daily fine calculation...');
  try {
    const overdueTransactions = await Transaction.find({
      status: 'issued',
      dueDate: { $lt: new Date() }
    }).populate('userId');

    for (const transaction of overdueTransactions) {
      const overdueDays = Math.ceil((new Date() - new Date(transaction.dueDate)) / (1000 * 60 * 60 * 24));
      const fine = overdueDays * FINE_PER_DAY;

      await User.findByIdAndUpdate(transaction.userId._id, {
        $inc: { fineBalance: fine }
      });
    }

    console.log(`Updated fines for ${overdueTransactions.length} overdue transactions`);
  } catch (error) {
    console.error('Error in cron job:', error);
  }
});

// Scheduled task for sending reminders (runs daily at 9 AM)
cron.schedule('0 9 * * *', async () => {
  console.log('Running daily reminder check...');
  try {
    const today = new Date();
    const threeDaysFromNow = new Date(today);
    threeDaysFromNow.setDate(today.getDate() + 3);
    
    const oneDayFromNow = new Date(today);
    oneDayFromNow.setDate(today.getDate() + 1);

    // Find transactions due in 3 days
    const threeDayReminders = await Transaction.find({
      dueDate: { 
        $gte: today,
        $lte: threeDaysFromNow
      },
      status: 'issued'
    }).populate('userId bookId');

    // Find transactions due tomorrow
    const oneDayReminders = await Transaction.find({
      dueDate: { 
        $gte: today,
        $lte: oneDayFromNow
      },
      status: 'issued'
    }).populate('userId bookId');

    // Find overdue transactions
    const overdueTransactions = await Transaction.find({
      dueDate: { $lt: today },
      status: 'issued'
    }).populate('userId bookId');

    // Send email reminders
    for (const transaction of threeDayReminders) {
      const daysRemaining = Math.ceil((transaction.dueDate - today) / (1000 * 60 * 60 * 24));
      await sendDueDateReminderEmail(transaction.userId, transaction.bookId, transaction.dueDate, daysRemaining);
    }

    for (const transaction of oneDayReminders) {
      const daysRemaining = Math.ceil((transaction.dueDate - today) / (1000 * 60 * 60 * 24));
      await sendDueDateReminderEmail(transaction.userId, transaction.bookId, transaction.dueDate, daysRemaining);
    }

    for (const transaction of overdueTransactions) {
      const daysOverdue = Math.ceil((today - transaction.dueDate) / (1000 * 60 * 60 * 24));
      const fine = daysOverdue * FINE_PER_DAY;
      await sendOverdueEmail(transaction.userId, transaction.bookId, transaction.dueDate, fine);
    }
  } catch (error) {
    console.error('Error in reminder cron job:', error);
  }
});

// Scheduled task for overdue notifications (runs daily at 10 AM)
cron.schedule('0 10 * * *', async () => {
  console.log('Running overdue check...');
  try {
    const today = new Date();
    
    const overdueTransactions = await Transaction.find({
      dueDate: { $lt: today },
      status: 'issued'
    }).populate('userId bookId');

    for (const transaction of overdueTransactions) {
      const daysOverdue = Math.ceil((today - transaction.dueDate) / (1000 * 60 * 60 * 24));
      const fine = daysOverdue * FINE_PER_DAY;
      
      await sendOverdueNotification(transaction.userId, transaction.bookId, transaction.dueDate, fine);
    }

    console.log(`Sent ${overdueTransactions.length} overdue notifications`);

  } catch (error) {
    console.error('Error in overdue cron job:', error);
  }
});

// Test WhatsApp configuration
app.post('/api/test-whatsapp', async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    
    console.log('Testing WhatsApp configuration...');
    console.log('Environment variables loaded:');
    console.log('TWILIO_ACCOUNT_SID:', process.env.TWILIO_ACCOUNT_SID ? 'Set' : 'Not set');
    console.log('TWILIO_AUTH_TOKEN:', process.env.TWILIO_AUTH_TOKEN ? 'Set' : 'Not set');
    console.log('WHATSAPP_FROM_NUMBER:', process.env.WHATSAPP_FROM_NUMBER);
    
    const testMessage = "🧪 Test message from Digital Library System";
    await sendWhatsAppNotification(phoneNumber, testMessage);
    
    res.json({ message: 'Test WhatsApp message sent successfully!' });
  } catch (error) {
    console.error('Test WhatsApp error:', error);
    res.status(500).json({ 
      message: 'Test failed', 
      error: error.message 
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
