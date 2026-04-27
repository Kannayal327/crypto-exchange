import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { db, storage } from "../../firebase/firebase";
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import {
  User, Mail, Phone, MapPin, Globe, Camera,
  Edit3, Save, X, Shield, CreditCard, Lock,
  Eye, EyeOff, CheckCircle, AlertCircle,
  Clock, Trash2, Plus, ArrowRight,
} from "lucide-react";
import "./ProfilePage.css";

/* ── KYC Badge ── */
function KYCBadge({ status }) {
  const map = {
    approved: { label: "KYC Verified",      cls: "pp-kyc--verified", Icon: CheckCircle },
    pending:  { label: "KYC Pending",       cls: "pp-kyc--pending",  Icon: Clock       },
    rejected: { label: "KYC Rejected",      cls: "pp-kyc--rejected", Icon: AlertCircle },
    none:     { label: "KYC Not Submitted", cls: "pp-kyc--none",     Icon: Shield      },
  };
  const cfg = map[status] || map.none;
  return (
    <span className={`pp-kyc-badge ${cfg.cls}`}>
      <cfg.Icon size={12} /> {cfg.label}
    </span>
  );
}

/* ── Toast ── */
function Toast({ msg, type, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, []);
  return (
    <div className={`pp-toast pp-toast--${type}`}>
      {type === "success" ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
      {msg}
    </div>
  );
}

/* ════════════ MAIN ════════════ */
export default function ProfilePage() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const fileRef   = useRef();

  const [tab,        setTab]        = useState("profile");
  const [profile,    setProfile]    = useState({ displayName: "", phone: "", city: "", country: "India", bio: "" });
  const [editing,    setEditing]    = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [avatarUrl,  setAvatarUrl]  = useState("");
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [kycStatus,  setKycStatus]  = useState("none");
  const [accounts,   setAccounts]   = useState([]);
  const [accsLoad,   setAccsLoad]   = useState(false);
  const [pw,         setPw]         = useState({ cur: "", next: "", confirm: "" });
  const [showPw,     setShowPw]     = useState({ cur: false, next: false, confirm: false });
  const [pwBusy,     setPwBusy]     = useState(false);
  const [pwErr,      setPwErr]      = useState("");
  const [pwOk,       setPwOk]       = useState("");
  const [toast,      setToast]      = useState(null);

  const showToast = (msg, type = "success") => setToast({ msg, type });

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    loadProfile();
    loadKYC();
    loadAccounts();
  }, [user]);

  async function loadProfile() {
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const d = snap.data();
        setProfile(p => ({ ...p, ...d }));
        if (d.avatarUrl) setAvatarUrl(d.avatarUrl);
      } else {
        setProfile(p => ({ ...p, displayName: user.displayName || "" }));
        if (user.photoURL) setAvatarUrl(user.photoURL);
      }
    } catch (e) { console.error(e); }
  }

  async function loadKYC() {
    try {
      const snap = await getDoc(doc(db, "kyc_submissions", user.uid));
      setKycStatus(snap.exists() ? (snap.data().status || "pending") : "none");
    } catch (e) {}
  }

  async function loadAccounts() {
    setAccsLoad(true);
    try {
      const snap = await getDocs(collection(db, "users", user.uid, "bankAccounts"));
      setAccounts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {}
    setAccsLoad(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await setDoc(doc(db, "users", user.uid), { ...profile, email: user.email, updatedAt: new Date() }, { merge: true });
      if (profile.displayName !== user.displayName)
        await updateProfile(user, { displayName: profile.displayName });
      setEditing(false);
      showToast("Profile saved!");
    } catch (e) { showToast("Save failed.", "error"); }
    setSaving(false);
  }

  async function handleAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast("Max 2 MB.", "error"); return; }
    setAvatarBusy(true);
    try {
      const r = ref(storage, `avatars/${user.uid}`);
      await uploadBytes(r, file);
      const url = await getDownloadURL(r);
      setAvatarUrl(url);
      await updateProfile(user, { photoURL: url });
      await setDoc(doc(db, "users", user.uid), { avatarUrl: url }, { merge: true });
      showToast("Photo updated!");
    } catch (e) { showToast("Upload failed.", "error"); }
    setAvatarBusy(false);
  }

  async function handleChangePassword() {
    setPwErr(""); setPwOk("");
    if (!pw.cur)             { setPwErr("Enter current password."); return; }
    if (pw.next.length < 6)  { setPwErr("Min 6 characters."); return; }
    if (pw.next !== pw.confirm) { setPwErr("Passwords don't match."); return; }
    setPwBusy(true);
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, pw.cur));
      await updatePassword(user, pw.next);
      setPwOk("Password changed!");
      setPw({ cur: "", next: "", confirm: "" });
    } catch (e) {
      setPwErr(e.code === "auth/wrong-password" ? "Current password is wrong." : e.message);
    }
    setPwBusy(false);
  }

  async function deleteAccount(id) {
    if (!confirm("Remove this account?")) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "bankAccounts", id));
      setAccounts(a => a.filter(x => x.id !== id));
      showToast("Account removed.");
    } catch (e) { showToast("Failed to remove.", "error"); }
  }

  const initial = (profile.displayName || user?.email || "U").charAt(0).toUpperCase();

  return (
    <div className="pp">
      {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}

      {/* ══ HERO ══ */}
      <div className="pp-hero">
        <div className="pp-hero__inner">
          {/* avatar */}
          <div className="pp-avatar-wrap">
            <div className="pp-avatar">
              {avatarUrl ? <img src={avatarUrl} alt="avatar" /> : <span>{initial}</span>}
              {avatarBusy && <div className="pp-avatar__busy"><div className="pp-spin" /></div>}
            </div>
            <button className="pp-avatar__cam" onClick={() => fileRef.current?.click()} title="Change photo">
              <Camera size={13} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
          </div>

          {/* info */}
          <div className="pp-hero__info">
            <h1>{profile.displayName || user?.email?.split("@")[0] || "Your Name"}</h1>
            <p className="pp-hero__email"><Mail size={13} />{user?.email}</p>
            <KYCBadge status={kycStatus} />
          </div>

          {/* cta */}
          <div className="pp-hero__cta">
            <Link to="/" className="pp-btn pp-btn--ghost">New Exchange</Link>
            <Link to="/kyc" className="pp-btn pp-btn--primary">
              {kycStatus === "approved" ? "View KYC" : "Complete KYC"}
            </Link>
          </div>
        </div>
      </div>

      {/* ══ TABS ══ */}
      <div className="pp-tabs">
        {[
          { id: "profile",  label: "Profile",       Icon: User       },
          { id: "security", label: "Security",       Icon: Lock       },
          { id: "accounts", label: "Bank Accounts",  Icon: CreditCard },
          { id: "kyc",      label: "KYC Status",     Icon: Shield     },
        ].map(t => (
          <button key={t.id} className={`pp-tab ${tab === t.id ? "pp-tab--active" : ""}`} onClick={() => setTab(t.id)}>
            <t.Icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {/* ══ CONTENT ══ */}
      <div className="pp-body">

        {/* ── PROFILE TAB ── */}
        {tab === "profile" && (
          <div className="pp-card">
            <div className="pp-card__head">
              <h2><User size={17} /> Personal Information</h2>
              {!editing
                ? <button className="pp-outline-btn" onClick={() => setEditing(true)}><Edit3 size={14} /> Edit</button>
                : <div className="pp-row-gap">
                    <button className="pp-ghost-btn" onClick={() => { setEditing(false); loadProfile(); }}><X size={14} /> Cancel</button>
                    <button className="pp-btn pp-btn--primary pp-btn--sm" onClick={handleSave} disabled={saving}>
                      <Save size={14} /> {saving ? "Saving…" : "Save"}
                    </button>
                  </div>
              }
            </div>
            <div className="pp-fields">
              <div className="pp-field">
                <label><User size={12} />Full Name</label>
                {editing
                  ? <input className="pp-input" value={profile.displayName} onChange={e => setProfile(p => ({ ...p, displayName: e.target.value }))} placeholder="Your full name" />
                  : <p>{profile.displayName || <em>Not set</em>}</p>}
              </div>
              <div className="pp-field">
                <label><Mail size={12} />Email</label>
                <p className="pp-locked">{user?.email} <Lock size={11} /></p>
              </div>
              <div className="pp-field">
                <label><Phone size={12} />Phone</label>
                {editing
                  ? <input className="pp-input" value={profile.phone || ""} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} placeholder="+91 XXXXX XXXXX" />
                  : <p>{profile.phone || <em>Not set</em>}</p>}
              </div>
              <div className="pp-field">
                <label><MapPin size={12} />City</label>
                {editing
                  ? <input className="pp-input" value={profile.city || ""} onChange={e => setProfile(p => ({ ...p, city: e.target.value }))} placeholder="Your city" />
                  : <p>{profile.city || <em>Not set</em>}</p>}
              </div>
              <div className="pp-field">
                <label><Globe size={12} />Country</label>
                {editing
                  ? <select className="pp-input" value={profile.country || "India"} onChange={e => setProfile(p => ({ ...p, country: e.target.value }))}>
                      {["India","USA","UK","UAE","Singapore","Other"].map(c => <option key={c}>{c}</option>)}
                    </select>
                  : <p>{profile.country || "India"}</p>}
              </div>
              <div className="pp-field pp-field--full">
                <label><Edit3 size={12} />Bio</label>
                {editing
                  ? <textarea className="pp-input pp-textarea" rows={3} value={profile.bio || ""} onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))} placeholder="A short bio…" />
                  : <p>{profile.bio || <em>No bio added</em>}</p>}
              </div>
            </div>
          </div>
        )}

        {/* ── SECURITY TAB ── */}
        {tab === "security" && (
          <div className="pp-card">
            <div className="pp-card__head">
              <h2><Lock size={17} /> Security Settings</h2>
            </div>
            <div className="pp-security-wrap">
              {/* change password */}
              <div className="pp-box">
                <h3>Change Password</h3>
                <p>Use at least 8 characters with numbers and symbols.</p>
                {pwErr && <div className="pp-alert pp-alert--err"><AlertCircle size={14} />{pwErr}</div>}
                {pwOk  && <div className="pp-alert pp-alert--ok"><CheckCircle  size={14} />{pwOk}</div>}
                <div className="pp-pw-stack">
                  {[
                    { key: "cur",     label: "Current Password",    ph: "Current password"    },
                    { key: "next",    label: "New Password",         ph: "New password"         },
                    { key: "confirm", label: "Confirm New Password", ph: "Confirm new password" },
                  ].map(f => (
                    <div key={f.key} className="pp-field">
                      <label>{f.label}</label>
                      <div className="pp-pw-wrap">
                        <input className="pp-input" type={showPw[f.key] ? "text" : "password"}
                          value={pw[f.key]} onChange={e => setPw(p => ({ ...p, [f.key]: e.target.value }))} placeholder={f.ph} />
                        <button className="pp-eye" type="button" onClick={() => setShowPw(s => ({ ...s, [f.key]: !s[f.key] }))}>
                          {showPw[f.key] ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="pp-btn pp-btn--primary pp-btn--full" onClick={handleChangePassword} disabled={pwBusy}>
                  {pwBusy ? "Changing…" : "Change Password"}
                </button>
              </div>
              {/* account info */}
              <div className="pp-box">
                <h3>Account Info</h3>
                {[
                  { label: "Email",  value: user?.email },
                  { label: "UID",    value: user?.uid, mono: true },
                  { label: "Joined", value: user?.metadata?.creationTime
                      ? new Date(user.metadata.creationTime).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })
                      : "—" },
                ].map(row => (
                  <div key={row.label} className="pp-info-row">
                    <span>{row.label}</span>
                    <strong className={row.mono ? "pp-mono" : ""}>{row.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── ACCOUNTS TAB ── */}
        {tab === "accounts" && (
          <div className="pp-card">
            <div className="pp-card__head">
              <h2><CreditCard size={17} /> Saved Accounts</h2>
              <Link to="/bank-accounts" className="pp-outline-btn"><Plus size={14} /> Add Account</Link>
            </div>
            {accsLoad ? (
              <div className="pp-empty"><div className="pp-spin" /></div>
            ) : accounts.length === 0 ? (
              <div className="pp-empty">
                <CreditCard size={40} />
                <p>No accounts saved yet</p>
                <Link to="/bank-accounts" className="pp-btn pp-btn--primary pp-btn--sm"><Plus size={14} /> Add Account</Link>
              </div>
            ) : (
              <div className="pp-accounts">
                {accounts.map(acc => (
                  <div key={acc.id} className="pp-account">
                    <div className="pp-account__icon">
                      {acc.type === "upi" ? "⚡" : acc.type === "crypto" ? "₿" : "🏦"}
                    </div>
                    <div className="pp-account__body">
                      <strong>{acc.nickname || "Account"}</strong>
                      <span>
                        {acc.type === "bank"   && `${acc.bankName || ""} · ${acc.accountNumber || ""}`}
                        {acc.type === "upi"    && acc.upiId}
                        {acc.type === "crypto" && acc.walletAddress}
                      </span>
                      {acc.ifsc && <small>IFSC: {acc.ifsc}</small>}
                    </div>
                    <div className="pp-account__tags">
                      {acc.isDefault && <span className="pp-tag pp-tag--default">Default</span>}
                      <span className={`pp-tag pp-tag--${acc.type}`}>{acc.type}</span>
                    </div>
                    <button className="pp-del" onClick={() => deleteAccount(acc.id)} title="Remove">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── KYC TAB ── */}
        {tab === "kyc" && (
          <div className="pp-card">
            <div className="pp-card__head">
              <h2><Shield size={17} /> KYC Status</h2>
            </div>
            <div className="pp-kyc-wrap">
              {kycStatus === "none" && (
                <div className="pp-kyc-state pp-kyc-state--none">
                  <div className="pp-kyc-icon">🔐</div>
                  <h3>Identity Not Verified</h3>
                  <p>Complete KYC to unlock higher limits and full platform access.</p>
                  <Link to="/kyc" className="pp-btn pp-btn--primary">Start KYC <ArrowRight size={15} /></Link>
                </div>
              )}
              {kycStatus === "pending" && (
                <div className="pp-kyc-state pp-kyc-state--pending">
                  <div className="pp-kyc-icon">⏳</div>
                  <h3>Under Review</h3>
                  <p>Your documents are being reviewed. Usually takes 24–48 hours.</p>
                  <Link to="/kyc" className="pp-btn pp-btn--ghost">View Submission</Link>
                </div>
              )}
              {kycStatus === "approved" && (
                <div className="pp-kyc-state pp-kyc-state--approved">
                  <div className="pp-kyc-icon">✅</div>
                  <h3>Fully Verified</h3>
                  <p>Your identity is confirmed. You have full access to trade.</p>
                  <Link to="/" className="pp-btn pp-btn--primary">Start Trading <ArrowRight size={15} /></Link>
                </div>
              )}
              {kycStatus === "rejected" && (
                <div className="pp-kyc-state pp-kyc-state--rejected">
                  <div className="pp-kyc-icon">❌</div>
                  <h3>Verification Rejected</h3>
                  <p>Your KYC was rejected. Please resubmit with clearer documents.</p>
                  <Link to="/kyc" className="pp-btn pp-btn--primary">Resubmit KYC <ArrowRight size={15} /></Link>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}