import { useState, useRef, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase/firebase";
import { User, Shield, Landmark, LogOut } from "lucide-react";
import navigationItems from "../../data/navigation";
import "./SiteHeader.css";

export default function SiteHeader() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await signOut(auth);
    navigate("/");
  };

  const userInitial = user?.email?.charAt(0)?.toUpperCase() || "U";

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="site-header" data-testid="site-header">
      <div className="site-header__notice">
        <div className="container site-header__notice-inner">
          <p>Third party payments not allowed, you should send money from your own account only.</p>
        </div>
      </div>
      <div className="site-header__main">
        <div className="container site-header__main-inner">
          <NavLink to="/" className="site-header__brand" aria-label="INR 2 USD Exchange home">
            <div className="site-header__brand-mark">INR</div>
            <div className="site-header__brand-copy">
              <strong>INR 2 USD</strong>
              <span>Exchange Since 2018</span>
            </div>
          </NavLink>
          <div className="site-header__meta">
            <div className="site-header__meta-item">
              <span className="site-header__meta-icon">O</span>
              <div className="site-header__meta-copy">
                <p>Operator</p>
                <span className="site-header__status">Online</span>
              </div>
            </div>
            <div className="site-header__meta-item">
              <span className="site-header__meta-icon">T</span>
              <div className="site-header__meta-copy">
                <p>Work Time: 9.00AM to 5.00PM IST</p>
              </div>
            </div>
          </div>
          <nav className="site-header__nav" aria-label="Primary">
            {navigationItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  isActive ? "site-header__link site-header__link--active" : "site-header__link"
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          {user ? (
            <div className="site-header__user-area" ref={dropdownRef}>
              <NavLink to="/dashboard" className="site-header__dashboard-link" data-testid="dashboard-link">Dashboard</NavLink>
              <div className="site-header__profile-wrap">
                <button
                  className="site-header__avatar"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  data-testid="profile-avatar-btn"
                >
                  {userInitial}
                </button>
                {dropdownOpen && (
                  <div className="site-header__dropdown" data-testid="profile-dropdown">
                    <div className="site-header__dropdown-header">
                      <div className="site-header__dropdown-avatar">{userInitial}</div>
                      <div className="site-header__dropdown-info">
                        <strong>{user.email}</strong>
                      </div>
                    </div>
                    <div className="site-header__dropdown-divider" />
                    <NavLink to="/profile" className="site-header__dropdown-item" onClick={() => setDropdownOpen(false)} data-testid="dropdown-profile">
                      <User size={16} /> Profile
                    </NavLink>
                    <NavLink to="/Kyc" className="site-header__dropdown-item" onClick={() => setDropdownOpen(false)} data-testid="dropdown-kyc-status">
                      <Shield size={16} /> KYC Status
                    </NavLink>
                    <NavLink to="/bank-accounts" className="site-header__dropdown-item" onClick={() => setDropdownOpen(false)} data-testid="dropdown-bank-accounts">
                      <Landmark size={16} /> Bank Accounts
                    </NavLink>
                    <div className="site-header__dropdown-divider" />
                    <button className="site-header__dropdown-item site-header__dropdown-item--logout" onClick={handleLogout} data-testid="dropdown-logout">
                      <LogOut size={16} /> Log Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <NavLink to="/login" className="site-header__login" data-testid="login-nav-button">Login</NavLink>
          )}
        </div>
      </div>
    </header>
  );
}