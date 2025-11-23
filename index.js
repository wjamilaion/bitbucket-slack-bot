require('dotenv').config();
const express = require('express');
const axios = require('axios');
const crypto = require('crypto');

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

// Handle different Bitbucket events
async function handleBitbucketEvent(event, payload) {
  let slackMessage = null;

  switch (event) {
    case 'pullrequest:created':
      slackMessage = formatPullRequestCreated(payload);
      break;
    case 'pullrequest:updated':
      slackMessage = formatPullRequestUpdated(payload);
      break;
    case 'pullrequest:fulfilled':
      slackMessage = formatPullRequestMerged(payload);
      break;
    case 'pullrequest:rejected':
      slackMessage = formatPullRequestDeclined(payload);
      break;
    case 'pullrequest:comment_created':
      slackMessage = formatPullRequestComment(payload);
      break;
    case 'pullrequest:approved':
      slackMessage = formatPullRequestApproved(payload);
      break;
    case 'pullrequest:unapproved':
      slackMessage = formatPullRequestUnapproved(payload);
      break;
    default:
      console.log(`Unhandled event type: ${event}`);
      return;
  }

  if (slackMessage) {
    await sendToSlack(slackMessage);
  }
}

// Format PR created message
function formatPullRequestCreated(payload) {
  const pr = payload.pullrequest;
  const actor = payload.actor;
  const repo = payload.repository;

  const prUrl = pr.links.html.href;
  const userUrl = actor.links.html.href;
  const sourceBranch = pr.source.branch.name;
  const destBranch = pr.destination.branch.name;

  return {
    attachments: [
      {
        color: '#205081',
        fallback: `${actor.display_name} created pull request #${pr.id}`,
        pretext: `*Bitbucket* APP ${formatTime(pr.created_on)}`,
        author_name: actor.display_name,
        author_link: userUrl,
        author_icon: actor.links.avatar.href,
        title: `${actor.display_name} created pull request #${pr.id}`,
        title_link: prUrl,
        text: `*${pr.title}*\n\`${sourceBranch}\` → \`${destBranch}\``,
        fields: [
          {
            title: 'Description',
            value: pr.description || pr.summary?.raw || 'No description provided',
            short: false
          },
          {
            title: 'Reviewers',
            value: formatReviewers(pr.reviewers),
            short: false
          }
        ],
        footer: repo.name,
        footer_icon: repo.links.avatar.href,
        mrkdwn_in: ['text', 'pretext', 'fields']
      }
    ]
  };
}

// Format PR updated message
function formatPullRequestUpdated(payload) {
  const pr = payload.pullrequest;
  const actor = payload.actor;
  const repo = payload.repository;

  const prUrl = pr.links.html.href;
  const userUrl = actor.links.html.href;
  const sourceBranch = pr.source.branch.name;
  const destBranch = pr.destination.branch.name;

  return {
    attachments: [
      {
        color: '#205081',
        fallback: `${actor.display_name} updated pull request #${pr.id}`,
        pretext: `*Bitbucket* APP ${formatTime(pr.updated_on)}`,
        author_name: actor.display_name,
        author_link: userUrl,
        author_icon: actor.links.avatar.href,
        title: `${actor.display_name} updated pull request #${pr.id}`,
        title_link: prUrl,
        text: `*${pr.title}*\n\`${sourceBranch}\` → \`${destBranch}\``,
        footer: repo.name,
        footer_icon: repo.links.avatar.href,
        mrkdwn_in: ['text', 'pretext']
      }
    ]
  };
}

// Format PR merged message
function formatPullRequestMerged(payload) {
  const pr = payload.pullrequest;
  const actor = payload.actor;
  const repo = payload.repository;

  const prUrl = pr.links.html.href;
  const userUrl = actor.links.html.href;
  const sourceBranch = pr.source.branch.name;
  const destBranch = pr.destination.branch.name;

  return {
    attachments: [
      {
        color: '#14892c',
        fallback: `${actor.display_name} merged pull request #${pr.id}`,
        pretext: `*Bitbucket* APP ${formatTime(pr.updated_on)}`,
        author_name: actor.display_name,
        author_link: userUrl,
        author_icon: actor.links.avatar.href,
        title: `🎉 ${actor.display_name} merged pull request #${pr.id}`,
        title_link: prUrl,
        text: `*${pr.title}*\n\`${sourceBranch}\` → \`${destBranch}\``,
        fields: pr.reviewers && pr.reviewers.length > 0 ? [
          {
            title: 'Reviewers',
            value: formatReviewers(pr.reviewers),
            short: false
          }
        ] : [],
        footer: repo.name,
        footer_icon: repo.links.avatar.href,
        mrkdwn_in: ['text', 'pretext', 'fields']
      }
    ]
  };
}

// Format PR declined message
function formatPullRequestDeclined(payload) {
  const pr = payload.pullrequest;
  const actor = payload.actor;
  const repo = payload.repository;

  const prUrl = pr.links.html.href;
  const userUrl = actor.links.html.href;

  return {
    attachments: [
      {
        color: '#d04437',
        fallback: `${actor.display_name} declined pull request #${pr.id}`,
        pretext: `*Bitbucket* APP ${formatTime(pr.updated_on)}`,
        author_name: actor.display_name,
        author_link: userUrl,
        author_icon: actor.links.avatar.href,
        title: `${actor.display_name} declined pull request #${pr.id}`,
        title_link: prUrl,
        text: `*${pr.title}*`,
        footer: repo.name,
        footer_icon: repo.links.avatar.href,
        mrkdwn_in: ['text', 'pretext']
      }
    ]
  };
}

// Format PR comment message
function formatPullRequestComment(payload) {
  const pr = payload.pullrequest;
  const actor = payload.actor;
  const repo = payload.repository;
  const comment = payload.comment;

  const prUrl = pr.links.html.href;
  const userUrl = actor.links.html.href;

  return {
    attachments: [
      {
        color: '#205081',
        fallback: `${actor.display_name} commented on pull request #${pr.id}`,
        pretext: `*Bitbucket* APP ${formatTime(comment.created_on)}`,
        author_name: actor.display_name,
        author_link: userUrl,
        author_icon: actor.links.avatar.href,
        title: `${actor.display_name} commented on pull request #${pr.id}`,
        title_link: prUrl,
        text: `*${pr.title}*\n\n${comment.content.raw}`,
        footer: repo.name,
        footer_icon: repo.links.avatar.href,
        mrkdwn_in: ['text', 'pretext']
      }
    ]
  };
}

// Format PR approved message
function formatPullRequestApproved(payload) {
  const pr = payload.pullrequest;
  const actor = payload.actor;
  const repo = payload.repository;
  const approval = payload.approval;

  const prUrl = pr.links.html.href;
  const userUrl = actor.links.html.href;
  
  // Use approval date if available, otherwise fall back to PR updated time
  const timestamp = (approval && approval.date) ? approval.date : pr.updated_on;

  return {
    attachments: [
      {
        color: '#14892c',
        fallback: `${actor.display_name} approved pull request #${pr.id}`,
        pretext: `*Bitbucket* APP ${formatTime(timestamp)}`,
        author_name: actor.display_name,
        author_link: userUrl,
        author_icon: actor.links.avatar.href,
        title: `✅ ${actor.display_name} approved pull request #${pr.id}`,
        title_link: prUrl,
        text: `*${pr.title}*`,
        footer: repo.name,
        footer_icon: repo.links.avatar.href,
        mrkdwn_in: ['text', 'pretext']
      }
    ]
  };
}

// Format PR unapproved message
function formatPullRequestUnapproved(payload) {
  const pr = payload.pullrequest;
  const actor = payload.actor;
  const repo = payload.repository;
  const approval = payload.approval;

  const prUrl = pr.links.html.href;
  const userUrl = actor.links.html.href;
  
  // Use approval date if available, otherwise fall back to PR updated time
  const timestamp = (approval && approval.date) ? approval.date : pr.updated_on;

  return {
    attachments: [
      {
        color: '#f6c342',
        fallback: `${actor.display_name} unapproved pull request #${pr.id}`,
        pretext: `*Bitbucket* APP ${formatTime(timestamp)}`,
        author_name: actor.display_name,
        author_link: userUrl,
        author_icon: actor.links.avatar.href,
        title: `${actor.display_name} unapproved pull request #${pr.id}`,
        title_link: prUrl,
        text: `*${pr.title}*`,
        footer: repo.name,
        footer_icon: repo.links.avatar.href,
        mrkdwn_in: ['text', 'pretext']
      }
    ]
  };
}

// Helper function to format reviewers
function formatReviewers(reviewers) {
  if (!reviewers || reviewers.length === 0) {
    return 'No reviewers assigned';
  }

  return reviewers
    .map(reviewer => {
      const approved = reviewer.approved ? '✓ ' : '';
      return `${approved}<${reviewer.links.html.href}|${reviewer.display_name}>`;
    })
    .join(', ');
}

// Helper function to format time
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = hours % 12 || 12;
  const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;

  return `${formattedHours}:${formattedMinutes} ${ampm}`;
}

// Send message to Slack
async function sendToSlack(message) {
  if (!SLACK_WEBHOOK_URL) {
    console.error('SLACK_WEBHOOK_URL is not configured');
    return;
  }

  try {
    await axios.post(SLACK_WEBHOOK_URL, message, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    console.log('Message sent to Slack successfully');
  } catch (error) {
    console.error('Error sending message to Slack:', error.response?.data || error.message);
  }
}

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

