const recipientLimit = 36;
const messageLimit = 180;

export function makeCardLink(page, to, message) {
  const greeting = message.trim().slice(0, messageLimit);
  if (!greeting) return null;

  const url = new URL(page);
  url.hash = new URLSearchParams({ to: to.trim().slice(0, recipientLimit), message: greeting }).toString();
  return url.href;
}

export function readCard(hash) {
  if (hash.length > 2200) return null;

  const params = new URLSearchParams(hash.slice(1));
  const message = params.get('message')?.trim();
  const to = params.get('to')?.trim() ?? '';
  if (!message || message.length > messageLimit || to.length > recipientLimit) return null;
  return { to, message };
}
