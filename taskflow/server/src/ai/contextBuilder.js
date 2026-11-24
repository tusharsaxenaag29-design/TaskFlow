/**
 * contextBuilder.js
 * Builds delimited user data blocks for Groq LLM calls.
 * STRICT SECURITY RULE:
 * - NO Prisma or database access.
 * - NEVER includes emails, tokens, passwords, or other project data.
 * - Wraps untrusted text in strict delimiter blocks.
 */

export const wrapUserData = (content) => {
  return `<<<USER_DATA>>>\n${content}\n<<<END_USER_DATA>>>`;
};

export const buildParseTaskContext = ({ text, memberNames = [], labelNames = [], today, timezone = 'UTC' }) => {
  return [
    `Current Date: ${today}`,
    `User Timezone: ${timezone}`,
    `Available Project Members: ${memberNames.length > 0 ? memberNames.join(', ') : 'None'}`,
    `Available Project Labels: ${labelNames.length > 0 ? labelNames.join(', ') : 'None'}`,
    wrapUserData(text)
  ].join('\n\n');
};

export const buildBreakdownContext = ({ goal, columnNames = [], labelNames = [] }) => {
  return [
    `Board Columns: ${columnNames.join(', ')}`,
    `Project Labels: ${labelNames.length > 0 ? labelNames.join(', ') : 'None'}`,
    wrapUserData(goal)
  ].join('\n\n');
};

export const buildSuggestContext = ({ title, description = '', labelNames = [] }) => {
  return [
    `Available Project Labels: ${labelNames.length > 0 ? labelNames.join(', ') : 'None'}`,
    wrapUserData(`Title: ${title}\nDescription: ${description || 'None'}`)
  ].join('\n\n');
};

export const buildSummaryContext = ({ taskFacts, activityLines = [] }) => {
  return [
    `Summary Facts:`,
    JSON.stringify(taskFacts, null, 2),
    `Recent Activity Log (Last 50 entries):`,
    activityLines.length > 0 ? activityLines.join('\n') : 'No recent activity.'
  ].join('\n\n');
};
