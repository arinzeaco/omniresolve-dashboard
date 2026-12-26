import assert from "node:assert/strict";
import test from "node:test";
import { COMING_SOON, visibleNav } from "../src/nav.js";

function labelsFor(user) {
  return visibleNav(user).flatMap((group) => group.items.map((item) => item.label));
}

test("an admin sees every live view and the coming-soon slots", () => {
  const labels = labelsFor({ company_id: 1, role: "admin" });
  for (const label of [
    "Overview",
    "Available",
    "Needs update",
    "Held a month",
    "Refund approvals",
    "All tickets",
    "Resolved",
    "Documents",
    "Site key",
    "Ticket widget",
    "Team",
    "Customers",
    "Reports",
    "CSAT",
    "Assignment",
    "SLA",
    "Macros",
    "Internal notes",
    "Notifications",
    "Audit log",
    "Channels",
    "Automation",
    "Similar answers",
  ]) {
    assert.ok(labels.includes(label), label);
  }
  assert.equal(new Set(labels).size, labels.length);
});

test("a personal account does not see company tools", () => {
  const labels = labelsFor({ company_id: null, role: "user" });
  assert.ok(labels.includes("Available"));
  assert.ok(labels.includes("Needs update"));
  assert.ok(labels.includes("Held a month"));
  assert.ok(labels.includes("Documents"));
  assert.equal(labels.includes("Refund approvals"), false);
  assert.equal(labels.includes("Team"), false);
  assert.equal(labels.includes("Ticket widget"), false);
});

test("staff see approvals and the ticket widget, not documents or team", () => {
  const labels = labelsFor({ company_id: 4, role: "staff" });
  assert.ok(labels.includes("Refund approvals"));
  assert.ok(labels.includes("Ticket widget"));
  assert.equal(labels.includes("Documents"), false);
  assert.equal(labels.includes("Site key"), false);
  assert.equal(labels.includes("Team"), false);
});

test("coming soon pages name the missing API", () => {
  assert.ok(COMING_SOON.every((item) => item.title && item.why && item.missing));
  assert.equal(COMING_SOON.length, 11);
});
