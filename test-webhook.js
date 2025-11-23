#!/usr/bin/env node

/**
 * Test script to send a mock Bitbucket webhook request with proper authentication
 * Usage: node test-webhook.js [webhook-url] [secret]
 */

const crypto = require('crypto');
const axios = require('axios');

// Parse command line arguments
const webhookUrl = process.argv[2] || 'http://localhost:3000/webhook/bitbucket';
const secret = process.argv[3] || process.env.BITBUCKET_WEBHOOK_SECRET || '';

// Mock pull request created payload (simplified)
const mockPayload = {
  pullrequest: {
    id: 1234,
    title: "Test PR - Authentication Check",
    description: "This is a test pull request to verify webhook authentication",
    state: "OPEN",
    created_on: new Date().toISOString(),
    updated_on: new Date().toISOString(),
    source: {
      branch: {
        name: "feature/test-auth"
      }
    },
    destination: {
      branch: {
        name: "main"
      }
    },
    author: {
      display_name: "Test User",
      links: {
        html: { href: "https://bitbucket.org/testuser" },
        avatar: { href: "https://secure.gravatar.com/avatar/?d=identicon" }
      }
    },
    links: {
      html: { href: "https://bitbucket.org/repo/pull-requests/1234" }
    },
    reviewers: [
      {
        display_name: "Reviewer One",
        approved: false,
        links: {
          html: { href: "https://bitbucket.org/reviewer1" }
        }
      }
    ]
  },
  actor: {
    display_name: "Test User",
    links: {
      html: { href: "https://bitbucket.org/testuser" },
      avatar: { href: "https://secure.gravatar.com/avatar/?d=identicon" }
    }
  },
  repository: {
    name: "test-repository",
    links: {
      avatar: { href: "https://secure.gravatar.com/avatar/?d=identicon" }
    }
  }
};

async function sendTestWebhook() {
  console.log('🧪 Testing Bitbucket Webhook Authentication\n');
  console.log(`📡 Webhook URL: ${webhookUrl}`);
  console.log(`🔐 Secret: ${secret ? '***configured***' : '⚠️  not set'}\n`);

  const payloadString = JSON.stringify(mockPayload);
  const headers = {
    'Content-Type': 'application/json',
    'X-Event-Key': 'pullrequest:created',
    'User-Agent': 'Bitbucket-Webhooks/2.0'
  };

  // Calculate signature if secret is provided
  if (secret) {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(payloadString);
    const signature = hmac.digest('hex');
    headers['X-Hub-Signature'] = `sha256=${signature}`;
    console.log(`✅ Generated signature: sha256=${signature.substring(0, 16)}...\n`);
  } else {
    console.log('⚠️  Warning: No secret provided. Testing without authentication.\n');
  }

  try {
    console.log('📤 Sending request...\n');
    const response = await axios.post(webhookUrl, mockPayload, { headers });
    
    console.log('✅ Success!');
    console.log(`Status: ${response.status} ${response.statusText}`);
    console.log(`Response:`, response.data);
    console.log('\n🎉 Webhook authentication is working correctly!');
    console.log('Check your Slack channel for the test message.');
    
  } catch (error) {
    if (error.response) {
      console.error('❌ Request failed!');
      console.error(`Status: ${error.response.status} ${error.response.statusText}`);
      console.error(`Response:`, error.response.data);
      
      if (error.response.status === 401) {
        console.error('\n🔒 Authentication failed. Possible reasons:');
        console.error('   1. Secret mismatch between test script and bot');
        console.error('   2. Secret not configured in bot (.env file)');
        console.error('   3. Invalid signature format');
        console.error('\n💡 Make sure BITBUCKET_WEBHOOK_SECRET in .env matches the secret parameter');
      }
    } else if (error.request) {
      console.error('❌ No response received!');
      console.error('   Is the bot running?');
      console.error(`   Tried to connect to: ${webhookUrl}`);
    } else {
      console.error('❌ Error:', error.message);
    }
    process.exit(1);
  }
}

// Display usage if help is requested
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Usage: node test-webhook.js [webhook-url] [secret]

Arguments:
  webhook-url    URL of your webhook endpoint (default: http://localhost:3000/webhook/bitbucket)
  secret         Webhook secret for authentication (default: from BITBUCKET_WEBHOOK_SECRET env var)

Examples:
  # Test with default localhost and env var secret
  node test-webhook.js

  # Test with custom URL
  node test-webhook.js http://localhost:3000/webhook/bitbucket

  # Test with custom URL and secret
  node test-webhook.js http://localhost:3000/webhook/bitbucket my-secret-key

  # Test without authentication
  node test-webhook.js http://localhost:3000/webhook/bitbucket ""

Environment Variables:
  BITBUCKET_WEBHOOK_SECRET    Default secret to use if not provided as argument
`);
  process.exit(0);
}

sendTestWebhook();

