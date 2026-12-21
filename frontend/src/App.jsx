import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import { useAuth } from "./context/AuthContext";
import BrowseItems from "./pages/BrowseItems";
import ItemDetail from "./pages/ItemDetail";
import AuthPage from "./pages/AuthPage";
import ReportItem from "./pages/ReportItem";
import MyDashboard from "./pages/MyDashboard";
import AdminClaims from "./pages/AdminClaims";

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container page"><div className="card empty-state">Loading...</div></div>;
  if (!user) return <Navigate to="/auth?mode=login" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<BrowseItems />} />
          <Route path="/items/:id" element={<ItemDetail />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/report"
            element={
              <ProtectedRoute>
                <ReportItem />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <MyDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/claims"
            element={
              <ProtectedRoute adminOnly>
                <AdminClaims />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">Campus Lost &amp; Found (CLF) &bull; PERN Web Application</div>
      </footer>
    </div>
  );
}
