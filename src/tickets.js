// GET /items/ does not store refund_amount. The billing step writes the
// proposed amount into summary: "for amount 12.50".
const SUMMARY_AMOUNT = /amount\s+\$?\s*(\d+(?:\.\d{1,2})?)/i;
const TEXT_AMOUNT = /\$?\s*(\d+(?:\.\d{1,2})?)/;

// A paused graph is kept on the dashboard for this many days.
export const INTERRUPT_KEEP_DAYS = 30;

export function normalizeStatus(status) {
  const value = String(status ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const dot = value.lastIndexOf(".");
  return dot === -1 ? value : value.slice(dot + 1);
}

export function isPendingApproval(status) {
  return normalizeStatus(status) === "pending_approval";
}

export function isResolvedStatus(status) {
  return normalizeStatus(status) === "resolved";
}

export function statusLabel(status) {
  const value = normalizeStatus(status);
  if (value === "pending_approval") return "Pending approval";
  if (value === "processing") return "Processing";
  if (value === "resolved") return "Resolved";
  if (value === "open") return "Open";
  return value ? value.replaceAll("_", " ") : "Unknown";
}

export function statusClass(status) {
  const value = normalizeStatus(status);
  if (value === "resolved") return "pill ok";
  if (value === "pending_approval") return "pill wait";
  if (value === "open") return "pill open";
  if (value === "processing") return "pill run";
  return "pill";
}

export function currentRefundAmount(ticket) {
  const fromSummary = String(ticket?.summary || "").match(SUMMARY_AMOUNT);
  if (fromSummary) return Number(fromSummary[1]);
  const fromText = String(ticket?.ticket_text || "").match(TEXT_AMOUNT);
  if (fromText) return Number(fromText[1]);
  return null;
}

export function formatAmount(value) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return `$${Number(value).toFixed(2)}`;
}

export function approvalAmount(raw) {
  const text = String(raw ?? "").trim();
  if (text === "") return { ok: true, amount: null };
  const amount = Number(text);
  if (!Number.isFinite(amount) || amount < 0) return { ok: false, amount: null };
  return { ok: true, amount };
}

// The items timestamp is naive UTC. A value with no zone is read as UTC.
export function parseTimestamp(value) {
  if (!value) return null;
  const text = String(value).trim().replace(" ", "T");
  const hasZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(text);
  const date = new Date(hasZone ? text : `${text}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function ticketAgeDays(ticket, now = new Date()) {
  const then = parseTimestamp(ticket?.timestamp);
  if (!then) return null;
  return Math.floor((now.getTime() - then.getTime()) / 86400000);
}

export function ageLabel(ticket, now = new Date()) {
  const days = ticketAgeDays(ticket, now);
  if (days == null) return "—";
  if (days <= 0) return "Today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

export function formatWhen(ticket) {
  const date = parseTimestamp(ticket?.timestamp);
  if (!date) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function isPasswordApproval(ticket) {
  return (
    isPendingApproval(ticket?.status) &&
    String(ticket?.summary || "").includes("Password reset is waiting for staff approval")
  );
}

export function isPasswordVerification(ticket) {
  return (
    normalizeStatus(ticket?.status) === "processing" &&
    String(ticket?.action || "").trim().toLowerCase() === "verify identity"
  );
}

export function passwordResetExpiry(ticket) {
  const match = String(ticket?.summary || "").match(
    /until (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)/,
  );
  if (!match) return null;
  const date = new Date(match[1]);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function passwordResetExpired(ticket, now = new Date()) {
  const expiry = passwordResetExpiry(ticket);
  return expiry != null && now.getTime() > expiry.getTime();
}

// Refund pause, password-reset pause, identity questions, or the email ask.
export function interruptKind(ticket) {
  if (isPasswordApproval(ticket)) return "password";
  if (isPendingApproval(ticket?.status)) return "refund";
  if (isPasswordVerification(ticket)) return "verify";
  if (normalizeStatus(ticket?.status) === "processing" && !String(ticket?.email || "").trim()) {
    return "email";
  }
  return null;
}

export function isHeldInterrupt(ticket) {
  return interruptKind(ticket) != null;
}

export function keepState(ticket, now = new Date()) {
  const age = ticketAgeDays(ticket, now);
  if (age == null) return { kept: true, daysLeft: null, age: null };
  const daysLeft = INTERRUPT_KEEP_DAYS - age;
  return { kept: daysLeft >= 0, daysLeft, age };
}

export function keepLabel(ticket, now = new Date()) {
  const state = keepState(ticket, now);
  if (state.age == null) return "Kept";
  if (state.kept) {
    if (state.daysLeft === 0) return "Last day of the 30-day keep";
    if (state.daysLeft === 1) return "Kept · 1 day left";
    return `Kept · ${state.daysLeft} days left`;
  }
  const over = -state.daysLeft;
  return over === 1
    ? "Past the 30-day keep by 1 day"
    : `Past the 30-day keep by ${over} days`;
}

// Workable tickets: open, or still processing, and not paused for a person.
export function isAvailable(ticket) {
  if (isHeldInterrupt(ticket)) return false;
  const status = normalizeStatus(ticket?.status);
  return status === "open" || status === "processing";
}

// The graph finished without closing the ticket, so the error may have changed.
export function needsErrorCheck(ticket) {
  return normalizeStatus(ticket?.status) === "open";
}

export function isResolved(ticket) {
  return isResolvedStatus(ticket?.status);
}

export function ticketsForView(tickets, view) {
  const list = Array.isArray(tickets) ? tickets : [];
  if (view === "available") return list.filter(isAvailable);
  if (view === "needs-update") return list.filter(needsErrorCheck);
  if (view === "held") return list.filter(isHeldInterrupt);
  if (view === "resolved") return list.filter(isResolved);
  if (view === "pending") return list.filter((ticket) => isPendingApproval(ticket?.status));
  return list;
}

export function matchesQuery(ticket, query) {
  const needle = String(query ?? "").trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    ticket?.id,
    ticket?.ticket_text,
    ticket?.summary,
    ticket?.email,
    ticket?.category,
    ticket?.ticket_type,
    ticket?.diagnosis,
    ticket?.action,
    ticket?.status,
  ]
    .filter((part) => part != null && part !== "")
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export function summarize(tickets, now = new Date()) {
  const list = Array.isArray(tickets) ? tickets : [];
  return {
    all: list.length,
    available: list.filter(isAvailable).length,
    needsUpdate: list.filter(needsErrorCheck).length,
    held: list.filter(isHeldInterrupt).length,
    heldInsideWindow: list.filter((ticket) => isHeldInterrupt(ticket) && keepState(ticket, now).kept)
      .length,
    pending: list.filter((ticket) => isPendingApproval(ticket?.status)).length,
    resolved: list.filter(isResolved).length,
  };
}

export function countBy(tickets, field) {
  const counts = new Map();
  for (const ticket of tickets || []) {
    const key = String(ticket?.[field] || "Unset");
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
