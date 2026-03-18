# 📚 AI-Integrated Digital Library System

A comprehensive full-stack digital library management system with AI-powered features, role-based authentication, and modern UI.

## 🚀 Features

### Core Features
- **Role-Based Authentication**: Admin, Librarian, Student roles with approval system
- **Book Management**: Add, edit, delete, search books with MongoDB text indexing
- **Transaction Management**: Issue/return books with fine calculation
- **Reservation System**: Queue management for unavailable books
- **AI Integration**: 
  - Smart book recommendations based on reading history
  - Natural language search conversion
  - AI chatbot assistant for library queries
- **Automated Fine Calculation**: Daily cron job for overdue books
- **Modern Responsive UI**: Built with React, Tailwind CSS

### AI-Powered Features
- **Book Recommendations**: Personalized suggestions based on user history
- **Smart Search**: Natural language queries like "easy Java books"
- **AI Chatbot**: 24/7 library assistant for common queries
- **Query Enhancement**: AI converts natural language to MongoDB queries

## 🛠 Tech Stack

### Backend
- **Node.js + Express**: RESTful API server
- **MongoDB + Mongoose**: Database with text indexing
- **Google Generative AI (Gemini)**: AI features
- **bcryptjs**: Password hashing
- **node-cron**: Scheduled tasks
- **dotenv**: Environment variables

### Frontend
- **React 18**: UI framework
- **Vite**: Build tool
- **React Router**: Navigation
- **Tailwind CSS**: Styling
- **Lucide React**: Icons
- **Axios**: HTTP client

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- Google Generative AI API key

## 🚀 Quick Start

### 1. Clone and Setup
```bash
cd "digital lib"
```

### 2. Backend Setup
```bash
# Install backend dependencies
npm install

# Create .env file with your configurations
# Copy the provided .env template and update:
# - MONGODB_URI (your MongoDB connection string)
# - GEMINI_API_KEY (your Google AI API key)
# - DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD
```

### 3. Frontend Setup
```bash
# Navigate to client directory
cd client

# Install frontend dependencies
npm install
```

### 4. Environment Configuration
Update the `.env` file in the root directory:

```env
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/digital_library

# Server Configuration
PORT=5000

# Google Generative AI Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# Default Admin Credentials
DEFAULT_ADMIN_EMAIL=admin@library.com
DEFAULT_ADMIN_PASSWORD=admin123

# Fine Configuration
FINE_PER_DAY=5
```

### 5. Start the Application

#### Terminal 1 - Backend Server
```bash
# From root directory
npm start

# Or for development with auto-restart
npm run dev
```

#### Terminal 2 - Frontend Development Server
```bash
# From client directory
npm run dev
```

### 6. Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000

## 👤 Default Admin Account

- **Email**: admin@library.com
- **Password**: admin123
- **Role**: Admin (pre-approved)

## 🏗 Project Structure

```
digital lib/
├── server.js                 # Main backend server
├── package.json              # Backend dependencies
├── .env                      # Environment variables
├── client/                   # React frontend
│   ├── src/
│   │   ├── components/       # Reusable components
│   │   ├── contexts/         # React contexts
│   │   ├── pages/           # Page components
│   │   ├── App.jsx          # Main app component
│   │   └── main.jsx         # Entry point
│   ├── package.json          # Frontend dependencies
│   └── vite.config.js        # Vite configuration
└── README.md                 # This file
```

## 📚 User Roles & Permissions

### Main Admin
- ✅ Approve/reject user registrations
- ✅ Assign/modify user roles
- ✅ View all users and system statistics
- ✅ Monitor all transactions
- ✅ Access AI assistant

### Librarian
- ✅ Add/edit/delete books
- ✅ Issue/return books
- ✅ View transactions and overdue books
- ✅ Manage reservation queues
- ✅ Access AI assistant

### Student
- ✅ Search and browse books
- ✅ Reserve unavailable books
- ✅ View issued books and due dates
- ✅ Check fine balance
- ✅ Get AI recommendations
- ✅ Access AI assistant

## 🤖 AI Features

### 1. Book Recommendations
- Analyzes user's reading history
- Provides personalized book suggestions
- Categories: Fiction, Science, Technology, History, Arts

### 2. Smart Search
- Natural language queries
- Examples:
  - "Give me easy Java books"
  - "Find books about artificial intelligence"
  - "Show me mystery novels"

### 3. AI Chatbot
- 24/7 library assistance
- Answers questions about:
  - Book availability
  - Due dates and fines
  - Library policies
  - Book recommendations

## 📊 Database Schema

### Users Collection
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: String (admin/librarian/student),
  status: String (pending/approved/rejected),
  fineBalance: Number (default: 0),
  createdAt: Date
}
```

### Books Collection
```javascript
{
  title: String,
  author: String,
  category: String,
  totalCopies: Number,
  availableCopies: Number,
  isbn: String (unique),
  description: String,
  createdAt: Date
}
```

### Transactions Collection
```javascript
{
  bookId: ObjectId (ref: Book),
  userId: ObjectId (ref: User),
  issueDate: Date,
  dueDate: Date,
  returnDate: Date,
  fine: Number (default: 0),
  status: String (issued/returned)
}
```

### Reservations Collection
```javascript
{
  bookId: ObjectId (ref: Book),
  queue: [ObjectId] (array of user IDs),
  createdAt: Date
}
```

## 🔧 API Endpoints

### Authentication
- `POST /register` - User registration
- `POST /login` - User login
- `GET /users` - Get all users (admin only)
- `PUT /approve-user/:id` - Approve/reject user (admin only)

### Books
- `POST /add-book` - Add new book (librarian/admin)
- `GET /search-books` - Search books
- `DELETE /book/:id` - Delete book (librarian/admin)

### Transactions
- `POST /issue` - Issue book to user (librarian/admin)
- `POST /return` - Return book (librarian/admin)
- `GET /transactions` - Get transactions

### Reservations
- `POST /reserve` - Reserve book (student)
- `GET /queue/:bookId` - Get reservation queue

### AI Features
- `POST /ai/recommend` - Get book recommendations
- `POST /ai/chat` - Chat with AI assistant
- `POST /ai/search` - Smart search with AI

### System
- `GET /stats` - Get system statistics

## ⚙️ Configuration

### Fine Calculation
- **Default fine**: $5 per day
- **Calculation time**: Daily at midnight (cron job)
- **Update**: Automatic fine balance updates

### Book Loan Period
- **Default duration**: 14 days
- **Renewal**: Not implemented (can be added)

## 🔒 Security Features

- Password hashing with bcryptjs
- Role-based access control
- Admin approval for new registrations
- Input validation and sanitization
- CORS protection

## 🚀 Deployment Notes

### Environment Variables
Ensure all environment variables are properly set in production:
- `MONGODB_URI`
- `GEMINI_API_KEY`
- `PORT`
- `DEFAULT_ADMIN_EMAIL`
- `DEFAULT_ADMIN_PASSWORD`

### Production Build
```bash
# Build frontend
cd client
npm run build

# Start backend in production mode
cd ..
npm start
```

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check MONGODB_URI in .env file

2. **AI Features Not Working**
   - Verify GEMINI_API_KEY is valid
   - Check internet connection

3. **CORS Issues**
   - Ensure frontend is running on correct port
   - Check CORS configuration in server.js

4. **Authentication Issues**
   - Clear browser localStorage
   - Check user approval status

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section
2. Review the API documentation
3. Create an issue with detailed information

---

**Built with ❤️ using React, Node.js, MongoDB, and Google Generative AI**
