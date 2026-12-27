import { isPendingApproval } from "./tickets.js";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(
  /\/$/,
  "",
);

const TOKEN_KEY = "omniresolve_staff_token";
const COMPANY_KEY = "omniresolve_company_api_key";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getCompanyKey() {
  return localStorage.getItem(COMPANY_KEY) || "";
}

export function setCompanyKey(key) {
  if (key) localStorage.setItem(COMPANY_KEY, key);
  else localStorage.removeItem(COMPANY_KEY);
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function errorFromResponse(response) {
  let message = `Request failed (${response.status})`;
  try {
    const data = await response.json();
    if (typeof data.detail === "string") message = data.detail;
    else if (Array.isArray(data.detail)) {
      message = data.detail.map((item) => item.msg || JSON.stringify(item)).join(" ");
    }
  } catch {
    // The body was empty or not JSON.
  }
  return new ApiError(message, response.status);
}

export function apiBase() {
  return API_BASE;
}

export async function api(path, { method = "GET", body, auth = true, form = false } = {}) {
  const headers = { Accept: "application/json" };
  let payload;
  if (form) {
    payload = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: payload,
    });
  } catch {
    throw new ApiError("Cannot reach the API. Check that the backend is running.", 0);
  }

  if (response.status === 401 && auth) {
    setToken(null);
    window.dispatchEvent(new Event("omniresolve:unauthorized"));
  }
  if (!response.ok) throw await errorFromResponse(response);
  if (response.status === 204) return null;
  return response.json();
}

export function loginRequest(email, password) {
  return api("/auth/login", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
}

export function registerRequest(email, password) {
  return api("/auth/register", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
}

export function registerCompanyRequest(name, email, password) {
  return api("/companies/register", {
    method: "POST",
    auth: false,
    body: { name, email, password },
  });
}

export function fetchMe() {
  return api("/auth/me");
}

export async function fetchPendingApprovals() {
  const pageSize = 100;
  const pending = [];
  for (let skip = 0; skip < 2000; skip += pageSize) {
    const items = await api(`/items/?skip=${skip}&limit=${pageSize}`);
    const list = Array.isArray(items) ? items : [];
    for (const item of list) {
      if (isPendingApproval(item?.status)) pending.push(item);
    }
    if (list.length < pageSize) break;
  }
  return pending;
}

export function approveRefund(ticketId, amount) {
  return api(`/tickets/${ticketId}/approve-refund`, {
    method: "POST",
    body: { approved: true, amount },
  });
}

export function rejectRefund(ticketId) {
  return api(`/tickets/${ticketId}/approve-refund`, {
    method: "POST",
    body: { approved: false },
  });
}

export function submitPasswordAnswers(ticketId, answers, apiKey) {
  return api(`/tickets/${ticketId}/verify`, {
    method: "POST",
    auth: !apiKey,
    body: apiKey ? { answers, api_key: apiKey } : { answers },
  });
}

export function decidePasswordReset(ticketId, approved, identityVerified) {
  return api(`/tickets/${ticketId}/approve-password-reset`, {
    method: "POST",
    body: { approved, identity_verified: identityVerified },
  });
}

async function fetchPages(path) {
  const pageSize = 100;
  const rows = [];
  for (let skip = 0; skip < 2000; skip += pageSize) {
    const items = await api(`${path}?skip=${skip}&limit=${pageSize}`);
    const list = Array.isArray(items) ? items : [];
    rows.push(...list);
    if (list.length < pageSize) break;
  }
  return rows;
}

export function fetchMyTickets(personal) {
  return fetchPages(personal ? "/tickets/" : "/items/");
}

export function fetchDocuments() {
  return api("/documents");
}

export function uploadDocument(file) {
  const form = new FormData();
  form.append("file", file);
  return api("/documents/upload", { method: "POST", body: form, form: true });
}

export function publishDocument(documentId) {
  return api(`/documents/${documentId}/publish`, { method: "POST" });
}

export function unpublishDocument(documentId) {
  return api(`/documents/${documentId}/unpublish`, { method: "POST" });
}

export async function fetchWidgetKeyStatus() {
  try {
    return await api("/documents/widget-key");
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

export function createWidgetKey() {
  return api("/documents/widget-key", { method: "POST" });
}

export function askDocuments(apiKey, message) {
  return api("/widget/chat", {
    method: "POST",
    auth: false,
    body: { message, api_key: apiKey },
  });
}

export function createTicket({ personal, text, email }) {
  const body = { ticket_text: text };
  if (email) body.email = email;
  return api(personal ? "/tickets/" : "/items/", { method: "POST", body });
}

export function updateTicket(ticketId, body) {
  return api(`/items/${ticketId}`, { method: "PATCH", body });
}

export function deleteTicket(ticketId) {
  return api(`/items/${ticketId}`, { method: "DELETE" });
}

export function markRepeat(ticketId) {
  return api(`/tickets/${ticketId}/mark-repeat`, { method: "POST" });
}

export function markHelpful(ticketId) {
  return api(`/tickets/${ticketId}/mark-helpful`, { method: "POST" });
}

export function replyWithEmail(ticketId, email, apiKey) {
  return api(`/tickets/${ticketId}/email`, {
    method: "POST",
    auth: !apiKey,
    body: apiKey ? { email, api_key: apiKey } : { email },
  });
}

export function sendCompanyChat(message, email, apiKey) {
  const body = { message, api_key: apiKey };
  if (email) body.email = email;
  return api("/chat", { method: "POST", auth: false, body });
}

export function fetchTeam() {
  return api("/companies/users");
}

export function inviteStaff(email) {
  return api("/companies/users/invite", { method: "POST", body: { email } });
}

export function promoteStaff(userId) {
  return api(`/companies/users/${userId}/promote-admin`, { method: "POST" });
}

export function resendStaffInvite(userId) {
  return api(`/companies/users/${userId}/resend-invite`, { method: "POST" });
}

export function updateStaff(userId, body) {
  return api(`/companies/users/${userId}`, { method: "PATCH", body });
}
