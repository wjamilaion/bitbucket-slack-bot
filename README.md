# Bitbucket Slack Bot

[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![Node.js](https://img.shields.io/badge/node-%3E%3D14-brightgreen.svg)](https://nodejs.org/)

A custom Bitbucket to Slack integration bot that posts pull request updates to your Slack channel.
## Features

- 🔔 Real-time notifications for Bitbucket pull request events
- 📝 Formatted messages similar to official Bitbucket Slack bot
- ✅ Support for multiple PR events:
  - PR Created
  - PR Updated
  - PR Merged
  - PR Declined
  - PR Approved/Unapproved
  - PR Comments

## Prerequisites

- Node.js (v14 or higher)
- A Bitbucket repository
- A Slack workspace with webhook permissions

## Installation

1. **Clone or navigate to the project directory:**
   ```bash
   cd /Users/devsloop/work/bots
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```

4. **Edit `.env` file and add your Slack webhook URL and webhook secret:**
   ```
   SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
   PORT=3000
   BITBUCKET_WEBHOOK_SECRET=your-secure-random-secret-here
   ```
   
   Generate a secure random secret:
   ```bash
   # On Mac/Linux:
   openssl rand -hex 32
   
   # Or use any random string generator
   ```

## Getting Your Slack Webhook URL

1. Go to https://api.slack.com/apps
2. Click "Create New App" → "From scratch"
3. Name your app (e.g., "Bitbucket Bot") and select your workspace
4. Go to "Incoming Webhooks" in the left sidebar
5. Activate Incoming Webhooks
6. Click "Add New Webhook to Workspace"
7. Select the channel where you want notifications
8. Copy the webhook URL and paste it in your `.env` file

## Usage

### Development Mode (with auto-reload):
```bash
npm run dev
```

### Production Mode:
```bash
npm start
```

The bot will start running on `http://localhost:3000` (or the port you specified).

## Setting Up Bitbucket Webhook

1. Go to your Bitbucket repository
2. Navigate to **Repository Settings** → **Webhooks**
3. Click **Add webhook**
4. Configure the webhook:
   - **Title:** Slack Notifications
   - **URL:** Your bot's webhook URL (see deployment section below)
   - **Secret:** Enter the same secret you set in `BITBUCKET_WEBHOOK_SECRET` (⚠️ **Important for security!**)
   - **Status:** Active
   - **Triggers:** Select the following events:
     - Pull Request → Created
     - Pull Request → Updated
     - Pull Request → Merged
     - Pull Request → Declined
     - Pull Request → Comment created
     - Pull Request → Approved
     - Pull Request → Approval removed

5. Click **Save**

**⚠️ Security Note:** The secret field in Bitbucket must match the `BITBUCKET_WEBHOOK_SECRET` in your `.env` file. This ensures only Bitbucket can trigger your webhook endpoint.

## Deployment

For the webhook to work with Bitbucket, your bot needs to be publicly accessible. Here are some options:

### Option 1: Using ngrok (for testing)

```bash
# Install ngrok
npm install -g ngrok

# Start your bot
npm start

# In another terminal, expose it
ngrok http 3000
```

Use the ngrok HTTPS URL (e.g., `https://abc123.ngrok.io/webhook/bitbucket`) as your Bitbucket webhook URL.

### Option 2: Deploy to a server

Deploy to any Node.js hosting service:
- **Heroku**
- **DigitalOcean**
- **AWS EC2**
- **Render**
- **Railway**

Make sure to set the `SLACK_WEBHOOK_URL` environment variable in your deployment platform.

### Option 3: Using a reverse proxy

If you have a server with a public IP:
1. Set up nginx or Apache as a reverse proxy
2. Point your domain to the server
3. Configure SSL with Let's Encrypt
4. Proxy requests to your bot's port

## Testing

### Health Check

Test if the bot is running:

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "message": "Bitbucket Slack Bot is running",
  "authentication": "enabled"
}
```

### Test Webhook with Authentication

Use the included test script to send a mock webhook with proper authentication:

```bash
# Test with secret from .env file
npm test

# Or directly with node
node test-webhook.js

# Test with custom URL and secret
node test-webhook.js http://localhost:3000/webhook/bitbucket your-secret-here

# Test without authentication (will fail if secret is required)
node test-webhook.js http://localhost:3000/webhook/bitbucket ""
```

The test script will:
- ✅ Generate a valid HMAC-SHA256 signature
- ✅ Send a mock "Pull Request Created" event
- ✅ Verify authentication is working
- ✅ Send a test message to your Slack channel

**Expected output:**
```
🧪 Testing Bitbucket Webhook Authentication

📡 Webhook URL: http://localhost:3000/webhook/bitbucket
🔐 Secret: ***configured***

✅ Generated signature: sha256=a1b2c3d4...

📤 Sending request...

✅ Success!
Status: 200 OK
Response: { message: 'Event processed successfully' }

🎉 Webhook authentication is working correctly!
Check your Slack channel for the test message.

## Message Format

The bot formats messages to match the official Bitbucket Slack bot:

**Pull Request Created:**
```
Bitbucket APP 5:28 PM
👤 Asad Ali created pull request #1569

Fixed banner ui issue and added the black friday pill
fix/follow-up-banner → staging

Description: [PR description]
Reviewers: Uzair Abbas, Waqas Jamil
```

**Pull Request Merged:**
```
Bitbucket APP 1:06 PM
🎉 Uzair Abbas merged pull request #1374

chore/uui-v2-updated-preprompts-reponse-source
chore/uui-v2-updated-preprompts-reponse-source → staging

Reviewers: ✓ Waqas Jamil, ✓ Kevin Danikowski
```

## Customization

You can customize the message format by editing the format functions in `index.js`:

- `formatPullRequestCreated()`
- `formatPullRequestMerged()`
- `formatPullRequestUpdated()`
- etc.

## Troubleshooting

**Bot not receiving webhooks:**
- Verify your bot is publicly accessible
- Check Bitbucket webhook settings
- Look at webhook delivery logs in Bitbucket
- Ensure webhook URL is correct

**Authentication errors (401 Unauthorized):**
- Verify `BITBUCKET_WEBHOOK_SECRET` matches between Bitbucket and your `.env` file
- Check for extra spaces or newlines in the secret
- Look for signature verification errors in bot logs
- Ensure the secret is set in Bitbucket webhook configuration
- Try regenerating the secret and updating both places

**Messages not appearing in Slack:**
- Verify `SLACK_WEBHOOK_URL` is correct
- Check bot logs for errors
- Test webhook URL with curl

**Message formatting issues:**
- Check Slack attachment formatting documentation
- Verify JSON structure in format functions

**Webhook delivery failures in Bitbucket:**
- Check the webhook delivery history in Bitbucket settings
- Look for HTTP status codes (401 = auth failed, 500 = server error)
- Verify your bot is running and accessible
- Check bot logs for detailed error messages

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `SLACK_WEBHOOK_URL` | Your Slack incoming webhook URL | Yes | - |
| `BITBUCKET_WEBHOOK_SECRET` | Secret for webhook authentication (HMAC-SHA256) | **Yes (Production)** | - |
| `PORT` | Port to run the server on | No | 3000 |

**Note:** While `BITBUCKET_WEBHOOK_SECRET` is optional for development, it's **strongly recommended** for production to prevent unauthorized access.

## Security & Authentication

### Webhook Signature Verification

The bot uses **HMAC-SHA256 signature verification** to authenticate requests from Bitbucket. This ensures only authorized Bitbucket webhooks can trigger your bot.

**How it works:**
1. You set a secret in both Bitbucket (webhook configuration) and your bot (`.env` file)
2. Bitbucket signs each webhook payload with this secret using HMAC-SHA256
3. The signature is sent in the `X-Hub-Signature` header
4. Your bot calculates the expected signature and compares it
5. If signatures match, the request is processed; otherwise, it's rejected with 401

**Setting up authentication:**

1. Generate a secure secret:
   ```bash
   openssl rand -hex 32
   ```

2. Add to your `.env`:
   ```
   BITBUCKET_WEBHOOK_SECRET=your_generated_secret_here
   ```

3. Add the **same secret** to your Bitbucket webhook configuration (in the "Secret" field)

**Development Mode:**
- If `BITBUCKET_WEBHOOK_SECRET` is not set, the bot will accept all requests (with a warning)
- This is useful for local testing but should **NEVER** be used in production

**Production Security Checklist:**
- ✅ Always set `BITBUCKET_WEBHOOK_SECRET` in production
- ✅ Use a strong, randomly generated secret (32+ characters)
- ✅ Never commit `.env` to version control
- ✅ Use HTTPS in production (required by Bitbucket)
- ✅ Regenerate secrets if compromised
- ⚠️ Monitor logs for failed authentication attempts

## Support

For issues or questions, check the application logs:
```bash
npm start
```

The console will show all incoming events and any errors.

## License

ISC License - see the [LICENSE](LICENSE) file for details.

This project is free and open source. You can use, modify, and distribute it according to the terms of the ISC License.

