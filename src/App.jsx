import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import AppShell from "./components/layout/AppShell";
import HomePage from "./pages/HomePage/HomePage";
import AboutPage from "./pages/AboutPage/AboutPage";
import FaqPage from "./pages/FaqPage/FaqPage";
import TestimonialPage from "./pages/TestimonialPage/TestimonialPage";
import ContactPage from "./pages/ContactPage/ContactPage";
import ExchangePreviewPage from "./pages/ExchangePreviewPage/ExchangePreviewPage";
import TransactionProofPage from "./pages/TransactionProofPage/TransactionProofPage";
import ExchangeDetailsPage from "./pages/ExchangeDetailsPage/ExchangeDetailsPage";
import Dashboard from "./pages/Dashboard/dashboard";
import ProfilePage from "./pages/ProfilePage/ProfilePage";
import KYCPage from "./pages/KYCPage/KYCPage";
import AdminPage from "./pages/Admin/AdminPage";
import BankAccounts from "./pages/BankAccounts/BankAccounts";
import Login from "./pages/Login/login";
import NotFoundPage from "./pages/NotFoundPage/NotFoundPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Routes WITH site header/footer */}
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="/about"                    element={<AboutPage />} />
          <Route path="/faq"                      element={<FaqPage />} />
          <Route path="/testimonial"              element={<TestimonialPage />} />
          <Route path="/contact"                  element={<ContactPage />} />
          <Route path="/exchange/preview"         element={<ExchangePreviewPage />} />
          <Route path="/exchange/manual"          element={<TransactionProofPage />} />
          <Route path="/exchange/details/:exchangeId" element={<ExchangeDetailsPage />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/profile"   element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/kyc"       element={<ProtectedRoute><KYCPage /></ProtectedRoute>} />
          <Route path="/bank-accounts" element={<ProtectedRoute><BankAccounts /></ProtectedRoute>} />
          <Route path="*"          element={<NotFoundPage />} />
        </Route>

        {/* Routes WITHOUT site header/footer */}
        <Route path="/admin"         element={<AdminPage />} />
        <Route path="/login"         element={<Login />} />
        
      </Routes>
    </BrowserRouter>
  );
}