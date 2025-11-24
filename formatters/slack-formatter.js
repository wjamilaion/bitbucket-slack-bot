/**
 * Slack message formatters for Bitbucket events
 */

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

// Helper function to format time using Slack's date formatting
// This will automatically display in each viewer's local timezone
function formatTime(timestamp) {
  // Convert ISO timestamp to Unix timestamp (seconds since epoch)
  const unixTimestamp = Math.floor(new Date(timestamp).getTime() / 1000);
  
  // Use Slack's date formatting syntax
  // {date_short_pretty} at {time} shows like "Today at 3:45 PM" or "Nov 24 at 3:45 PM"
  return `<!date^${unixTimestamp}^{date_short_pretty} at {time}|${timestamp}>`;
}

export {
  formatPullRequestCreated,
  formatPullRequestUpdated,
  formatPullRequestMerged,
  formatPullRequestDeclined,
  formatPullRequestComment,
  formatPullRequestApproved,
  formatPullRequestUnapproved
};

