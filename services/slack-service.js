/**
 * Slack service for sending messages via webhook
 */

const { SLACK_WEBHOOK_URL } = process.env;

/**
 * Send message to Slack
 * @param {Object} message - The formatted Slack message object
 * @returns {Promise<void>}
 */
async function sendToSlack(message) {
  if (!SLACK_WEBHOOK_URL) {
    console.error('❌ SLACK_WEBHOOK_URL is not configured');
    return;
  }

  console.log('📤 Sending message to Slack...');

  try {
    const response = await fetch(SLACK_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(message)
    });
    
    const responseText = await response.text();
    
    // Slack returns "ok" on success, anything else is an error
    if (responseText === 'ok') {
      console.log('✅ Message sent to Slack successfully');
    } else {
      console.error('❌ Slack webhook returned unexpected response:', responseText);
      console.error('Status:', response.status);
      console.error('This usually means the message format is invalid');
    }
  } catch (error) {
    console.error('❌ Error sending message to Slack:');
    console.error('Message:', error.message);
    console.error('Error details:', error);
  }
}

export { sendToSlack };

