/**
 * Bitbucket webhook event handler
 */

import {
  formatPullRequestCreated,
  formatPullRequestUpdated,
  formatPullRequestMerged,
  formatPullRequestDeclined,
  formatPullRequestComment,
  formatPullRequestApproved,
  formatPullRequestUnapproved
} from '../formatters/slack-formatter.js';
import { sendToSlack } from '../services/slack-service.js';

/**
 * Handle different Bitbucket events
 * @param {string} event - The Bitbucket event type
 * @param {Object} payload - The webhook payload
 * @returns {Promise<void>}
 */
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

export { handleBitbucketEvent };

