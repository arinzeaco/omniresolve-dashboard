import assert from "node:assert/strict";
import test from "node:test";
import { canApprove, canConnectSite, isPersonal, roleLabel } from "../src/account.js";
import { DOCUMENT_ANSWER_PROMPT, siteKeyExample } from "../src/prompt.js";

test("personal, staff, and admin accounts get different tools", () => {
  const person = { company_id: null, role: "user" };
  const staff = { company_id: 1, role: "staff" };
  const admin = { company_id: 1, role: "admin" };

  assert.equal(isPersonal(person), true);
  assert.equal(canApprove(person), false);
  assert.equal(canConnectSite(person), true);
  assert.equal(roleLabel(person), "Normal user");

  assert.equal(canApprove(staff), true);
  assert.equal(canConnectSite(staff), false);
  assert.equal(roleLabel(staff), "Staff");

  assert.equal(canApprove(admin), true);
  assert.equal(canConnectSite(admin), true);
  assert.equal(roleLabel(admin), "Admin");
});

test("the site key example uses the document chat endpoint", () => {
  const example = siteKeyExample("http://localhost:8000/", "secret-key");
  assert.match(example, /POST http:\/\/localhost:8000\/widget\/chat/);
  assert.match(example, /X-API-Key: secret-key/);
  assert.match(DOCUMENT_ANSWER_PROMPT, /only the document excerpts/);
});
