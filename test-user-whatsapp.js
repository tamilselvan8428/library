const mongoose = require('mongoose');
const twilio = require('twilio');
require('dotenv').config();

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  console.log('Connected to MongoDB');
  
  // Twilio client
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const client = twilio(accountSid, authToken);
  
  // User schema (same as in server.js)
  const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    role: { type: String, enum: ['admin', 'librarian', 'student'], required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    fineBalance: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
  });
  
  const User = mongoose.model('User', userSchema);
  
  try {
    // Find a user with phone number
    const users = await User.find({ phone: { $exists: true, $ne: '' } });
    
    console.log(`Found ${users.length} users with phone numbers:`);
    
    if (users.length === 0) {
      console.log('No users found with phone numbers!');
      console.log('Please make sure users are registered with phone numbers.');
      process.exit(0);
    }
    
    // Display all users with phone numbers
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name} (${user.email}) - Phone: ${user.phone} - Role: ${user.role} - Status: ${user.status}`);
    });
    
    // Test with the first user
    const testUser = users[0];
    console.log(`\n🧪 Testing WhatsApp notification to: ${testUser.name} (${testUser.phone})`);
    
    // Send test message to the user's actual phone number
    const message = await client.messages.create({
      from: 'whatsapp:14155238886', // Use sandbox number
      to: `whatsapp:+${testUser.phone.replace(/[^\d]/g, '')}`,
      body: `🧪 Hi ${testUser.name}! This is a test message from your Digital Library WhatsApp system. Your phone number: ${testUser.phone} works perfectly! 📚`
    });
    
    console.log('✅ Test message sent successfully!');
    console.log('Message SID:', message.sid);
    console.log('Status:', message.status);
    console.log('To:', message.to);
    
    console.log('\n📱 If you received this message:');
    console.log('✅ The system will work for all users with their actual phone numbers!');
    console.log('✅ Book requests, issues, and reminders will go to users directly!');
    
    console.log('\n🔧 If you didn\'t receive this message:');
    console.log('1. Make sure you joined the WhatsApp sandbox: send "join" to +14155238886');
    console.log('2. Check if the phone number format is correct');
    console.log('3. Verify the user\'s phone number in the database');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code === 21612) {
      console.log('\n🔧 Solution: The recipient needs to join the WhatsApp Sandbox!');
      console.log('   Send "join" to +14155238886 on WhatsApp');
    }
  } finally {
    mongoose.connection.close();
  }
}).catch(err => {
  console.error('MongoDB connection error:', err);
});
