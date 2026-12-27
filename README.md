# OmniResolve dashboard

A separate React app for the local OmniResolve API. The signed-in workspace is a full-width agent dashboard: a sidebar of views, a search field, and the ticket list beside the ticket you have open.

- Create an account at `/register`. A normal user calls `POST /auth/register`. A company calls `POST /companies/register`, and that email becomes the company admin.
- Everyone signs in at `/login`. Staff do not register here. A company admin invites them by email from Team. The invited person sets a password from that link, and an admin can promote them.
- Views: Available, Needs update (open tickets, to check whether the error changed), Held a month (email and refund pauses, kept 30 days), All tickets, and Resolved. Company accounts also get Refund approvals.
- New ticket runs the graph. A company can edit the stored text, mark a repeat, send a missing email, approve a refund, and delete a ticket.
- A normal user and a company admin upload PDFs and create a site key (`POST /widget/chat`). A company also has a ticket widget (`POST /chat`) under Ticket widget.
- Reports count the tickets this account can already load. Customers, CSAT, assignment, SLA, macros, notes, notifications, audit, channels, automation, and similar-answer search are in the sidebar as coming soon. Those routes are not on the API yet.

## Run

Start the FastAPI app in `omniresolve` so it is available at `http://localhost:8000`.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The API base URL is `VITE_API_BASE_URL` in `.env` (see `.env.example`).

Refund approvals read the amount from the billing summary (`for amount 12.50`), then from the first number in the ticket text. Leave the override blank to send `"amount": null`.
# omniresolve-dashboard
