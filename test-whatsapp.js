const twilio = require('twilio');
require('dotenv').config();

// Your Twilio credentials from .env file
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const whatsappFrom = process.env.WHATSAPP_FROM_NUMBER;

// Phone number to send to (your number)
const phoneNumber = '+917871625908';

console.log('Starting WhatsApp test...');
console.log('Account SID:', accountSid ? 'Loaded' : 'Not loaded');
console.log('Auth Token:', authToken ? 'Loaded' : 'Not loaded');
console.log('From Number:', whatsappFrom);
console.log('To Number:', phoneNumber);

if (!accountSid || !authToken || !whatsappFrom) {
  console.error('Missing Twilio credentials in .env file!');
  console.log('Please make sure these are set in your .env file:');
  console.log('TWILIO_ACCOUNT_SID=your_account_sid');
  console.log('TWILIO_AUTH_TOKEN=your_auth_token');
  console.log('WHATSAPP_FROM_NUMBER=your_twilio_whatsapp_number');
  process.exit(1);
}

// Create Twilio client
const client = twilio(accountSid, authToken);

async function sendWhatsAppMessage() {
  try {
    console.log('Sending WhatsApp message...');
    
    const message = await client.messages.create({
      from: `whatsapp:${whatsappFrom}`,
      to: `whatsapp:${phoneNumber}`,
      body: '🧪 Hi! This is a test message from your Digital Library WhatsApp system!',
      contentSid: 'HXb5b62575e6e4ff6129ad7c8efe1f983e'
    });

    console.log('✅ WhatsApp message sent successfully!');
    console.log('Message SID:', message.sid);
    console.log('Status:', message.status);
    console.log('To:', message.to);
    console.log('From:', message.from);
    
  } catch (error) {
    console.error('❌ Error sending WhatsApp message:');
    console.error('Error Code:', error.code);
    console.error('Error Message:', error.message);
    console.error('Error Status:', error.status);
    console.error('Full Error:', error);
    
    // Common issues and solutions
    if (error.code === 21614) {
      console.log('\n🔧 Solution: The Content SID template is not approved or not found.');
      console.log('   Please check your Twilio WhatsApp template approval.');
    } else if (error.code === 21612) {
      console.log('\n🔧 Solution: The phone number is not opted in to receive WhatsApp messages.');
      console.log('   Please opt-in the number first or use the Twilio WhatsApp Sandbox.');
    } else if (error.code === 20003) {
      console.log('\n🔧 Solution: Authentication issue - check your Account SID and Auth Token.');
    } else if (error.code === 21611) {
      console.log('\n🔧 Solution: The "from" number is not WhatsApp-enabled.');
      console.log('   Please use a Twilio WhatsApp Business API number.');
    }
  }
}

// Run the test
sendWhatsAppMessage();
