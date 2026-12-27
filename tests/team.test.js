import assert from "node:assert/strict";
import test from "node:test";
import { isPendingInvite, teamErrorMessage, teamStatusLabel } from "../src/team.js";

test("a staff invite is pending until the account is activated", () => {
  const pending = { is_active: false, activated_at: null, role: "staff" };
  const inactive = { is_active: false, activated_at: "2026-12-27T00:00:00", role: "staff" };
  const active = { is_active: true, activated_at: "2026-12-27T00:00:00", role: "staff" };

  assert.equal(isPendingInvite(pending), true);
  assert.equal(teamStatusLabel(pending), "Pending");
  assert.equal(isPendingInvite(inactive), false);
  assert.equal(teamStatusLabel(inactive), "Inactive");
  assert.equal(isPendingInvite(active), false);
  assert.equal(teamStatusLabel(active), "Active");
});

test("expired and used invite errors stay specific", () => {
  assert.equal(
    teamErrorMessage({ message: "This invite link has expired.", status: 400 }, "fallback"),
    "This invite link has expired. Resend the invite to email a new link.",
  );
  assert.equal(
    teamErrorMessage({ message: "This invite was already used.", status: 400 }, "fallback"),
    "This invite was already used. That person can sign in with the password they chose.",
  );
  assert.equal(teamErrorMessage({ message: "Admin only", status: 403 }, "fallback"), "Admin only");
  assert.equal(teamErrorMessage({ message: "User is already an admin", status: 400 }, "fallback"), "User is already an admin");
  assert.equal(teamErrorMessage({}, "Could not invite that person."), "Could not invite that person.");
});
