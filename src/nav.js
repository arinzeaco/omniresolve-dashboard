import { canApprove, canConnectSite, isCompanyAdmin } from "./account.js";

// Surfaces a support workspace usually has. These have no OmniResolve route yet.
export const COMING_SOON = [
  {
    path: "customers",
    title: "Customers",
    why: "One place for each customer email, with every ticket they opened.",
    missing: "Tickets store an email. There is no customer table.",
  },
  {
    path: "csat",
    title: "CSAT",
    why: "A 1–5 score after a ticket is resolved. A score of 2 or lower marks a similar answer as a relapse.",
    missing: "The items table has csat_score. No route saves or lists it, and the ticket list does not return it.",
  },
  {
    path: "assignment",
    title: "Assignment",
    why: "Hand a ticket to one staff member and filter the inbox by owner.",
    missing: "A ticket belongs to a company or a person. It is not assigned to a staff user.",
  },
  {
    path: "sla",
    title: "SLA",
    why: "A clock for the first reply and for resolution, with breaches in the inbox.",
    missing: "A ticket has a timestamp and a status. It has no due date or policy.",
  },
  {
    path: "macros",
    title: "Macros",
    why: "Saved replies for password resets, refunds, and shipping.",
    missing: "There is no saved-reply store.",
  },
  {
    path: "notes",
    title: "Internal notes",
    why: "A private note on a ticket that the customer never sees.",
    missing: "A ticket stores diagnosis, action, and summary. It has no internal note.",
  },
  {
    path: "notifications",
    title: "Notifications",
    why: "An alert when a refund is waiting, or when a held interrupt is near the end of 30 days.",
    missing: "There is no notification feed.",
  },
  {
    path: "audit",
    title: "Audit log",
    why: "Who approved a refund, marked a repeat, or edited a ticket.",
    missing: "There is no audit table.",
  },
  {
    path: "channels",
    title: "Channels",
    why: "Email, chat, and the site widget as separate inboxes.",
    missing: "Chat and the site key both create tickets. A ticket has no channel field.",
  },
  {
    path: "automation",
    title: "Automation",
    why: "Rules you edit for billing and triage, before a person opens the ticket.",
    missing: "Routing is the ticket graph. There is no rule builder.",
  },
  {
    path: "similar",
    title: "Similar answers",
    why: "Search resolved tickets the way the graph does, before you answer a new one.",
    missing: "Resolved tickets are indexed for the graph. There is no staff search route.",
  },
];

const soonByPath = Object.fromEntries(COMING_SOON.map((item) => [item.path, item]));

function soonItem(path) {
  const item = soonByPath[path];
  return { to: `/${item.path}`, label: item.title, soon: true };
}

export const NAV = [
  {
    label: "Home",
    items: [{ to: "/", label: "Overview", end: true }],
  },
  {
    label: "Views",
    items: [
      { to: "/available", label: "Available", countKey: "available" },
      { to: "/needs-update", label: "Needs update", countKey: "needsUpdate" },
      { to: "/held", label: "Held a month", countKey: "held" },
      { to: "/approvals", label: "Refund approvals", countKey: "pending", company: true },
      { to: "/tickets", label: "All tickets", countKey: "all" },
      { to: "/resolved", label: "Resolved", countKey: "resolved" },
    ],
  },
  {
    label: "Knowledge",
    items: [
      { to: "/documents", label: "Documents", owner: true },
      { to: "/connect", label: "Site key", owner: true },
      { to: "/widget", label: "Ticket widget", company: true },
    ],
  },
  {
    label: "People",
    items: [
      { to: "/team", label: "Team", admin: true },
      soonItem("customers"),
    ],
  },
  {
    label: "Insight",
    items: [{ to: "/reports", label: "Reports" }, soonItem("csat")],
  },
  {
    label: "Coming soon",
    items: COMING_SOON.filter((item) => item.path !== "customers" && item.path !== "csat").map(
      (item) => soonItem(item.path),
    ),
  },
];

export function visibleNav(user) {
  return NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.company && !canApprove(user)) return false;
      if (item.owner && !canConnectSite(user)) return false;
      if (item.admin && !isCompanyAdmin(user)) return false;
      return true;
    }),
  })).filter((group) => group.items.length > 0);
}
