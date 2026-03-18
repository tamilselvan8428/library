const twilio = require('twilio');
require('dotenv').config();

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

// Use the Message SID from the previous test
const messageSid = 'MM6f56c635657bd80a24ad5b71c14dbea0';

console.log('Checking WhatsApp message status...');
console.log('Message SID:', messageSid);

const client = twilio(accountSid, authToken);

async function checkMessageStatus() {
  try {
    const message = await client.messages(messageSid).fetch();
    
    console.log('Message Details:');
    console.log('Status:', message.status);
    console.log('Direction:', message.direction);
    console.log('From:', message.from);
    console.log('To:', message.to);
    console.log('Body:', message.body);
    console.log('Date Created:', message.dateCreated);
    console.log('Date Updated:', message.dateUpdated);
    console.log('Price:', message.price);
    console.log('Price Unit:', message.priceUnit);
    console.log('API Version:', message.apiVersion);
    console.log('Error Code:', message.errorCode);
    console.log('Error Message:', message.errorMessage);
    
    // Common status explanations
    switch(message.status) {
      case 'queued':
        console.log('\n📋 Status: Queued - Message is waiting to be sent');
        break;
      case 'sending':
        console.log('\n📤 Status: Sending - Message is being sent');
        break;
      case 'sent':
        console.log('\n✅ Status: Sent - Message was sent to the carrier');
        break;
      case 'delivered':
        console.log('\n🎉 Status: Delivered - Message was delivered to the device');
        break;
      case 'undelivered':
        console.log('\n❌ Status: Undelivered - Message could not be delivered');
        break;
      case 'failed':
        console.log('\n💥 Status: Failed - Message sending failed');
        break;
    }
    
    if (message.errorCode) {
      console.log('\n⚠️ Error detected!');
      console.log('Error Code:', message.errorCode);
      console.log('Error Message:', message.errorMessage);
    }
    
  } catch (error) {
    console.error('Error checking message status:', error);
  }
}

checkMessageStatus();
