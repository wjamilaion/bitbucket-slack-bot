import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import { handleBitbucketEvent } from './handlers/webhook-handler.js';
import { sendToSlack } from './services/slack-service.js';

const app = express();
const PORT = process.env.PORT || 3000;
const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.BITBUCKET_WEBHOOK_SECRET;

// Middleware to parse JSON with raw body for signature verification
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf.toString('utf8');
  }
}));

// Middleware to verify Bitbucket webhook signature
function verifyBitbucketSignature(req, res, next) {
  // If no secret is configured, skip verification (development mode)
  if (!WEBHOOK_SECRET) {
    console.warn('⚠️  Warning: BITBUCKET_WEBHOOK_SECRET not configured. Skipping signature verification.');
    return next();
  }

  const signature = req.headers['x-hub-signature'];
  
  if (!signature) {
    console.error('❌ No signature header found in request');
    return res.status(401).json({ error: 'Unauthorized: No signature provided' });
  }

  // Bitbucket sends signature as "sha256=<hash>"
  const signatureParts = signature.split('=');
  if (signatureParts.length !== 2 || signatureParts[0] !== 'sha256') {
    console.error('❌ Invalid signature format');
    return res.status(401).json({ error: 'Unauthorized: Invalid signature format' });
  }

  const receivedSignature = signatureParts[1];

  // Calculate expected signature
  const hmac = crypto.createHmac('sha256', WEBHOOK_SECRET);
  hmac.update(req.rawBody || JSON.stringify(req.body));
  const expectedSignature = hmac.digest('hex');

  // Compare signatures using timing-safe comparison
  // First check lengths to avoid timingSafeEqual throwing on length mismatch
  if (receivedSignature.length !== expectedSignature.length) {
    console.error('❌ Signature verification failed: length mismatch');
    console.error(`Expected length: ${expectedSignature.length}, Received length: ${receivedSignature.length}`);
    return res.status(401).json({ error: 'Unauthorized: Invalid signature' });
  }

  if (!crypto.timingSafeEqual(Buffer.from(receivedSignature), Buffer.from(expectedSignature))) {
    console.error('❌ Signature verification failed');
    console.error(`Expected: ${expectedSignature}`);
    console.error(`Received: ${receivedSignature}`);
    return res.status(401).json({ error: 'Unauthorized: Invalid signature' });
  }

  console.log('✅ Signature verified successfully');
  next();
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Bitbucket Slack Bot is running',
    authentication: WEBHOOK_SECRET ? 'enabled' : 'disabled'
  });
});

// Main webhook endpoint for Bitbucket (with signature verification)
app.post('/webhook/bitbucket', verifyBitbucketSignature, async (req, res) => {
  try {
    const event = req.headers['x-event-key'];
    const payload = req.body;

    console.log(`Received event: ${event}`);

    // Process the event and send to Slack
    await handleBitbucketEvent(event, payload);

    res.status(200).json({ message: 'Event processed successfully' });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`🤖 Bitbucket Slack Bot is running on port ${PORT}`);
  console.log(`📡 Webhook URL: http://localhost:${PORT}/webhook/bitbucket`);
  console.log(`🔗 Slack Webhook: ${SLACK_WEBHOOK_URL ? 'Configured ✓' : 'Not configured ✗'}`);
  console.log(`🔐 Authentication: ${WEBHOOK_SECRET ? 'Enabled ✓' : 'Disabled ⚠️'}`);
  
  if (!WEBHOOK_SECRET) {
    console.warn('\n⚠️  WARNING: No webhook secret configured!');
    console.warn('   Set BITBUCKET_WEBHOOK_SECRET in .env for production security.');
    console.warn('   Anyone can send requests to your webhook endpoint.\n');
  }
});

