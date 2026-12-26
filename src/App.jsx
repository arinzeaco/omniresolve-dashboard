import { Navigate, Route, Routes } from "react-router-dom";
import { canApprove, canConnectSite, isCompanyAdmin } from "./account.js";
import { useAuth } from "./auth.jsx";
import Shell from "./components/Shell.jsx";
import { COMING_SOON } from "./nav.js";
import { TicketsProvider } from "./tickets-data.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import ComingSoonPage from "./pages/ComingSoonPage.jsx";
import ConnectPage from "./pages/ConnectPage.jsx";
import DocumentsPage from "./pages/DocumentsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import OverviewPage from "./pages/OverviewPage.jsx";
import PendingPage from "./pages/PendingPage.jsx";
import QueuePage from "./pages/QueuePage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ReportsPage from "./pages/ReportsPage.jsx";
import TeamPage from "./pages/TeamPage.jsx";

function RequireAuth({ children }) {
  const { token, ready } = useAuth();
  if (!ready) return <p className="boot">Checking session…</p>;
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function CompanyOnly({ children }) {
  const { user } = useAuth();
  if (!user) return <p className="muted">Loading account…</p>;
  if (!canApprove(user)) return <Navigate to="/" replace />;
  return children;
}

function OwnerOnly({ children }) {
  const { user } = useAuth();
  if (!user) return <p className="muted">Loading account…</p>;
  if (!canConnectSite(user)) return <Navigate to="/" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  if (!user) return <p className="muted">Loading account…</p>;
  if (!isCompanyAdmin(user)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <RequireAuth>
            <TicketsProvider>
              <Shell />
            </TicketsProvider>
          </RequireAuth>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="available" element={<QueuePage view="available" />} />
        <Route path="needs-update" element={<QueuePage view="needs-update" />} />
        <Route path="held" element={<QueuePage view="held" />} />
        <Route path="tickets" element={<QueuePage view="all" />} />
        <Route path="resolved" element={<QueuePage view="resolved" />} />
        <Route
          path="approvals"
          element={
            <CompanyOnly>
              <PendingPage />
            </CompanyOnly>
          }
        />
        <Route path="reports" element={<ReportsPage />} />
        <Route
          path="documents"
          element={
            <OwnerOnly>
              <DocumentsPage />
            </OwnerOnly>
          }
        />
        <Route
          path="connect"
          element={
            <OwnerOnly>
              <ConnectPage />
            </OwnerOnly>
          }
        />
        <Route
          path="widget"
          element={
            <CompanyOnly>
              <ChatPage />
            </CompanyOnly>
          }
        />
        <Route
          path="team"
          element={
            <AdminOnly>
              <TeamPage />
            </AdminOnly>
          }
        />
        {COMING_SOON.map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={<ComingSoonPage title={item.title} why={item.why} missing={item.missing} />}
          />
        ))}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
