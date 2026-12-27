import assert from "node:assert/strict";
import test from "node:test";
import {
  approvalAmount,
  currentRefundAmount,
  formatAmount,
  interruptKind,
  isAvailable,
  isHeldInterrupt,
  isPendingApproval,
  keepLabel,
  keepState,
  matchesQuery,
  needsErrorCheck,
  summarize,
  ticketsForView,
} from "../src/tickets.js";

test("only pending_approval tickets are selected", () => {
  assert.equal(isPendingApproval("pending_approval"), true);
  assert.equal(isPendingApproval("PENDING_APPROVAL"), true);
  assert.equal(isPendingApproval("TicketStatus.PENDING_APPROVAL"), true);
  assert.equal(isPendingApproval("resolved"), false);
  assert.equal(isPendingApproval("open"), false);
  assert.equal(isPendingApproval(null), false);
});

test("current refund prefers the billing summary, then the ticket text", () => {
  assert.equal(
    currentRefundAmount({
      summary: "Proposed billing action 'issue refund' for amount 12.50; waiting",
      ticket_text: "Please refund $99.00",
    }),
    12.5,
  );
  assert.equal(
    currentRefundAmount({
      summary: "No amount in this sentence",
      ticket_text: "I was debited $40.00 twice",
    }),
    40,
  );
  assert.equal(
    currentRefundAmount({ summary: "nothing", ticket_text: "no digits here" }),
    null,
  );
});

test("blank override sends null and a typed number is kept", () => {
  assert.deepEqual(approvalAmount(""), { ok: true, amount: null });
  assert.deepEqual(approvalAmount("  "), { ok: true, amount: null });
  assert.deepEqual(approvalAmount("0"), { ok: true, amount: 0 });
  assert.deepEqual(approvalAmount("15.5"), { ok: true, amount: 15.5 });
  assert.equal(approvalAmount("-1").ok, false);
  assert.equal(approvalAmount("abc").ok, false);
});

test("amounts render with two decimals", () => {
  assert.equal(formatAmount(12.5), "$12.50");
  assert.equal(formatAmount(null), "—");
});

const now = new Date("2026-12-21T00:00:00Z");

test("available, error-check, and held tickets are different queues", () => {
  const open = { id: 1, status: "open", email: "a@b.co", ticket_text: "still broken" };
  const running = { id: 2, status: "processing", email: "a@b.co", ticket_text: "in progress" };
  const needsEmail = { id: 3, status: "processing", email: "", ticket_text: "no address" };
  const refund = { id: 4, status: "PENDING_APPROVAL", email: "a@b.co", ticket_text: "refund me" };
  const done = { id: 5, status: "resolved", email: "a@b.co", ticket_text: "fixed" };
  const rows = [open, running, needsEmail, refund, done];

  assert.equal(isAvailable(open), true);
  assert.equal(isAvailable(running), true);
  assert.equal(isAvailable(needsEmail), false);
  assert.equal(isAvailable(refund), false);
  assert.equal(needsErrorCheck(open), true);
  assert.equal(needsErrorCheck(running), false);
  assert.equal(interruptKind(needsEmail), "email");
  assert.equal(interruptKind(refund), "refund");
  assert.equal(
    interruptKind({
      status: "pending_approval",
      summary: "Password reset is waiting for staff approval until 2026-12-26T12:15:00Z.",
    }),
    "password",
  );
  assert.equal(
    interruptKind({ status: "processing", email: "a@b.co", action: "verify identity" }),
    "verify",
  );
  assert.deepEqual(
    ticketsForView(rows, "available").map((ticket) => ticket.id),
    [1, 2],
  );
  assert.deepEqual(
    ticketsForView(rows, "needs-update").map((ticket) => ticket.id),
    [1],
  );
  assert.deepEqual(
    ticketsForView(rows, "held").map((ticket) => ticket.id),
    [3, 4],
  );
  assert.equal(matchesQuery(open, "broken"), true);
  assert.equal(matchesQuery(open, "refund"), false);
  assert.deepEqual(summarize(rows), {
    all: 5,
    available: 2,
    needsUpdate: 1,
    held: 2,
    heldInsideWindow: 2,
    pending: 1,
    resolved: 1,
  });
});

test("an interrupt is kept for 30 days and still listed after that", () => {
  const fresh = {
    status: "pending_approval",
    timestamp: "2026-12-11T00:00:00",
  };
  const lastDay = {
    status: "processing",
    email: null,
    timestamp: "2026-11-21T00:00:00",
  };
  const expired = {
    status: "pending_approval",
    timestamp: "2026-11-20T00:00:00",
  };

  assert.equal(isHeldInterrupt(fresh), true);
  assert.deepEqual(keepState(fresh, now), { kept: true, daysLeft: 20, age: 10 });
  assert.equal(keepLabel(fresh, now), "Kept · 20 days left");
  assert.equal(keepLabel(lastDay, now), "Last day of the 30-day keep");
  assert.equal(keepState(expired, now).kept, false);
  assert.equal(keepLabel(expired, now), "Past the 30-day keep by 1 day");
  assert.equal(isHeldInterrupt(expired), true);
});
