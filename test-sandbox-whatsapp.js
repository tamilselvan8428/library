const twilio = require('twilio');
require('dotenv').config();

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

// Use Twilio Sandbox number instead
const sandboxNumber = '14155238886'; // Twilio's default sandbox number
const phoneNumber = '+917871625908';

console.log('Testing WhatsApp Sandbox...');
console.log('Account SID:', accountSid ? 'Loaded' : 'Not loaded');
console.log('Sandbox Number:', sandboxNumber);
console.log('To Number:', phoneNumber);

const client = twilio(accountSid, authToken);

async function sendSandboxMessage() {
  try {
    console.log('Sending WhatsApp Sandbox message...');
    
    const message = await client.messages.create({
      from: `whatsapp:${sandboxNumber}`,
      to: `whatsapp:${phoneNumber}`,
      body: '🧪 Test message from Digital Library using WhatsApp Sandbox!'
    });

    console.log('✅ WhatsApp Sandbox message sent!');
    console.log('Message SID:', message.sid);
    console.log('Status:', message.status);
    
    // Check if you need to join the sandbox
    console.log('\n📱 If you didn\'t receive the message:');
    console.log('1. Send "join" to this WhatsApp number: +14155238886');
    console.log('2. Wait for the "You\'ve been added to the sandbox" message');
    console.log('3. Try this test again');
    
  } catch (error) {
    console.error('❌ Error sending WhatsApp Sandbox message:');
    console.error('Error Code:', error.code);
    console.error('Error Message:', error.message);
    
    if (error.code === 21612) {
      console.log('\n🔧 Solution: You need to join the WhatsApp Sandbox first!');
      console.log('   Send "join" to +14155238886 on WhatsApp');
    }
  }
}

sendSandboxMessage();
