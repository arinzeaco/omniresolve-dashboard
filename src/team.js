export function isPendingInvite(person) {
  return Boolean(person) && !person.is_active && !person.activated_at;
}

export function teamStatusLabel(person) {
  if (isPendingInvite(person)) return "Pending";
  return person?.is_active ? "Active" : "Inactive";
}

export function teamErrorMessage(error, fallback) {
  const message = typeof error?.message === "string" ? error.message.trim() : "";
  if (!message) return fallback;
  if (/expired/i.test(message)) {
    return "This invite link has expired. Resend the invite to email a new link.";
  }
  if (/already used/i.test(message)) {
    return "This invite was already used. That person can sign in with the password they chose.";
  }
  return message;
}
