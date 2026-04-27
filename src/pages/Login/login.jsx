import { useState } from "react";
import { auth } from "../../firebase/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { Shield, Eye, EyeOff, Mail, Lock, ArrowRight, Repeat } from "lucide-react";
import "./Login.css";

export default function Login() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const clearMessages = () => { setError(""); setSuccess(""); };

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError("Please enter email and password"); return; }
    clearMessages();
    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/");
    } catch (err) {
      setError(err.message.replace("Firebase: ", "").replace(/\(auth\/.*\)/, "").trim());
    } finally { setLoading(false); }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError("Please enter email and password"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    clearMessages();
    try {
      setLoading(true);
      await createUserWithEmailAndPassword(auth, email, password);
      navigate("/kyc");
    } catch (err) {
      setError(err.message.replace("Firebase: ", "").replace(/\(auth\/.*\)/, "").trim());
    } finally { setLoading(false); }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (!email) { setError("Enter your email address first"); return; }
    clearMessages();
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess("Password reset email sent! Check your inbox.");
    } catch (err) {
      setError(err.message.replace("Firebase: ", "").replace(/\(auth\/.*\)/, "").trim());
    }
  };

  return (
    <div className="login-page" data-testid="login-page">
      <div className="login-page__left">
        <div className="login-page__left-content">
          <div className="login-page__orb login-page__orb--1" />
          <div className="login-page__orb login-page__orb--2" />
          <div className="login-page__orb login-page__orb--3" />
          <div className="login-page__brand">
            <div className="login-page__brand-mark">INR</div>
            <h1>INR 2 USD<br /><span>Exchange</span></h1>
          </div>
          <p className="login-page__tagline">Fast, transparent crypto-to-INR exchange with manual verification and real-time tracking.</p>
          <div className="login-page__features">
            <div className="login-page__feature">
              <Shield size={20} />
              <span>Secure KYC Verification</span>
            </div>
            <div className="login-page__feature">
              <Repeat size={20} />
              <span>Instant Rate Calculation</span>
            </div>
            <div className="login-page__feature">
              <ArrowRight size={20} />
              <span>Fast Withdrawal Processing</span>
            </div>
          </div>
        </div>
      </div>

      <div className="login-page__right">
        <div className="login-page__card" data-testid="login-card">
          <div className="login-page__tabs" data-testid="login-tabs">
            <button
              className={`login-page__tab ${mode === "signin" ? "login-page__tab--active" : ""}`}
              onClick={() => { setMode("signin"); clearMessages(); }}
              data-testid="signin-tab"
            >
              Sign In
            </button>
            <button
              className={`login-page__tab ${mode === "signup" ? "login-page__tab--active" : ""}`}
              onClick={() => { setMode("signup"); clearMessages(); }}
              data-testid="signup-tab"
            >
              Sign Up
            </button>
          </div>

          <h2 className="login-page__title">
            {mode === "signin" ? "Welcome back" : mode === "signup" ? "Create account" : "Reset password"}
          </h2>
          <p className="login-page__subtitle">
            {mode === "signin" ? "Sign in to access your exchange dashboard" : mode === "signup" ? "Get started with secure crypto exchange" : "We'll send you a reset link"}
          </p>

          {error && <div className="login-page__alert login-page__alert--error" data-testid="login-error">{error}</div>}
          {success && <div className="login-page__alert login-page__alert--success" data-testid="login-success">{success}</div>}

          <form onSubmit={mode === "signin" ? handleSignIn : mode === "signup" ? handleSignUp : handleForgot} data-testid="login-form">
            <div className="login-page__field">
              <label htmlFor="login-email">Email</label>
              <div className="login-page__input-wrap">
                <Mail size={18} className="login-page__input-icon" />
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="login-email-input"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div className="login-page__field">
                <label htmlFor="login-password">Password</label>
                <div className="login-page__input-wrap">
                  <Lock size={18} className="login-page__input-icon" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    data-testid="login-password-input"
                  />
                  <button type="button" className="login-page__eye" onClick={() => setShowPassword(!showPassword)} data-testid="toggle-password">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            <button type="submit" className="login-page__submit" disabled={loading} data-testid="login-submit-button">
              {loading ? (
                <span className="login-page__spinner" />
              ) : (
                <>
                  {mode === "signin" ? "Sign In" : mode === "signup" ? "Create Account" : "Send Reset Link"}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {mode === "signin" && (
            <button className="login-page__forgot" onClick={() => { setMode("forgot"); clearMessages(); }} data-testid="forgot-password-link">
              Forgot your password?
            </button>
          )}
          {mode === "forgot" && (
            <button className="login-page__forgot" onClick={() => { setMode("signin"); clearMessages(); }} data-testid="back-to-signin">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}