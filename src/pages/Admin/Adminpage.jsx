import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebase/firebase";
import { collection, getDocs, doc, updateDoc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { LayoutDashboard, Users, Activity, Shield, Settings, CheckCircle, XCircle, Clock, Eye, Search, RefreshCw, Save, X, AlertCircle, Wallet, ChevronRight, ArrowUpRight, ArrowDownLeft, ExternalLink, LogOut, Menu, ChevronLeft } from "lucide-react";
import "./AdminPage.css";

const ADMIN_EMAILS = ["prathapvengatesan30@gmail.com", "piyushsaini680@gmail.com"];

function parseDate(v) {
  if (!v) return new Date(0);
  if (v?.seconds) return new Date(v.seconds * 1000);
  return new Date(v);
}
function fmtDate(v) {
  const d = parseDate(v);
  if (!d.getTime()) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtDateTime(v) {
  const d = parseDate(v);
  if (!d.getTime()) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

const TX_CFG = {
  "verification-pending": { label: "Verifying",  color: "#6366f1", bg: "rgba(99,102,241,.12)",  Icon: Clock },
  pending:                 { label: "Pending",    color: "#f59e0b", bg: "rgba(245,158,11,.12)",  Icon: Clock },
  processing:              { label: "Processing", color: "#3b82f6", bg: "rgba(59,130,246,.12)",  Icon: RefreshCw },
  completed:               { label: "Completed",  color: "#10b981", bg: "rgba(16,185,129,.12)",  Icon: CheckCircle },
  rejected:                { label: "Rejected",   color: "#ef4444", bg: "rgba(239,68,68,.12)",   Icon: XCircle },
};
const KYC_CFG = {
  pending:  { label: "Pending",  color: "#f59e0b", bg: "rgba(245,158,11,.12)",  Icon: Clock },
  approved: { label: "Approved", color: "#10b981", bg: "rgba(16,185,129,.12)",  Icon: CheckCircle },
  rejected: { label: "Rejected", color: "#ef4444", bg: "rgba(239,68,68,.12)",   Icon: XCircle },
};

function Badge({ status, type = "tx" }) {
  const cfg = (type === "kyc" ? KYC_CFG : TX_CFG)[status] || { label: status || "Unknown", color: "#94a3b8", bg: "rgba(148,163,184,.12)", Icon: Clock };
  return <span className="ab" style={{ color: cfg.color, background: cfg.bg }}><cfg.Icon size={11} /> {cfg.label}</span>;
}

function DirBadge({ dir, short }) {
  const cf = dir === "crypto-to-fiat";
  return (
    <span className={`adm-dir adm-dir--${cf ? "cf" : "fc"}`}>
      {cf ? <ArrowUpRight size={11} /> : <ArrowDownLeft size={11} />}
      {short ? (cf ? "C→F" : "F→C") : (cf ? "Crypto→Fiat" : "Fiat→Crypto")}
    </span>
  );
}

function ImgViewer({ url, label, onClose }) {
  return (
    <div className="aiv-bg" onClick={onClose}>
      <div className="aiv-box" onClick={e => e.stopPropagation()}>
        <div className="aiv-head">
          <span>{label}</span>
          <div style={{ display:"flex", gap:8 }}>
            <a href={url} target="_blank" rel="noreferrer" className="aiv-ext"><ExternalLink size={14} /> Open</a>
            <button className="aiv-close" onClick={onClose}><X size={16} /></button>
          </div>
        </div>
        <img src={url} alt={label} className="aiv-img" />
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate  = useNavigate();
  const [tab,     setTab]     = useState("overview");
  const [sidebar, setSidebar] = useState(true);
  const [loading, setLoading] = useState(true);
  const [toast,   setToast]   = useState(null);

  const [txList,   setTxList]   = useState([]);
  const [kycList,  setKycList]  = useState([]);
  const [userList, setUserList] = useState([]);

  const [selTx,       setSelTx]       = useState(null);
  const [txNewStatus, setTxNewStatus] = useState("");
  const [txSaving,    setTxSaving]    = useState(false);

  const [selKyc,    setSelKyc]    = useState(null);
  const [kycNote,   setKycNote]   = useState("");
  const [kycSaving, setKycSaving] = useState(false);
  const [imgView,   setImgView]   = useState(null);

  const [txSearch,   setTxSearch]   = useState("");
  const [txFilter,   setTxFilter]   = useState("all");
  const [kycSearch,  setKycSearch]  = useState("");
  const [kycFilter,  setKycFilter]  = useState("all");
  const [userSearch, setUserSearch] = useState("");

  const [settings, setSettings] = useState({
    bank:   { holderName:"", name:"", accountNumber:"", ifsc:"" },
    upi:    { upiId:"" },
    crypto: { usdt:{ TRC20:"", BEP20:"", ERC20:"" } },
    rates:  { usdt_inr:86 },
  });
  const [stSaving, setStSaving] = useState(false);
  const [stMsg,    setStMsg]    = useState("");

  const showToast = (msg, type = "ok") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/login"); return; }
    if (!ADMIN_EMAILS.includes(user.email)) { navigate("/"); return; }
    loadAll(); loadSettings();
  }, [user, authLoading]);

  async function loadAll() {
    setLoading(true);
    try {
      const [a, b, c] = await Promise.all([getDocs(collection(db,"transactions")), getDocs(collection(db,"kyc_submissions")), getDocs(collection(db,"users"))]);
      setTxList(a.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>parseDate(b.createdAt)-parseDate(a.createdAt)));
      setKycList(b.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>parseDate(b.submittedAt)-parseDate(a.submittedAt)));
      setUserList(c.docs.map(d=>({id:d.id,...d.data()})));
    } catch(e) { console.error(e); }
    setLoading(false);
  }

  async function loadSettings() {
    try {
      const s = await getDoc(doc(db,"adminSettings","paymentDetails"));
      if (s.exists()) setSettings(p=>({...p,...s.data()}));
    } catch(e) {}
  }

  const stats = useMemo(()=>({
    totalTx:     txList.length,
    completed:   txList.filter(t=>t.status==="completed").length,
    pending:     txList.filter(t=>["pending","processing","verification-pending"].includes(t.status)).length,
    rejected:    txList.filter(t=>t.status==="rejected").length,
    kycPending:  kycList.filter(k=>k.status==="pending").length,
    kycApproved: kycList.filter(k=>k.status==="approved").length,
    totalUsers:  userList.length,
  }),[txList,kycList,userList]);

  const filteredTx = useMemo(()=>txList.filter(t=>{
    const q=txSearch.toLowerCase();
    return (!q||(t.exchangeId||"").toLowerCase().includes(q)||(t.email||"").toLowerCase().includes(q))&&(txFilter==="all"||t.status===txFilter);
  }),[txList,txSearch,txFilter]);

  const filteredKyc = useMemo(()=>kycList.filter(k=>{
    const q=kycSearch.toLowerCase();
    return (!q||(k.email||"").toLowerCase().includes(q)||(k.fullName||"").toLowerCase().includes(q))&&(kycFilter==="all"||k.status===kycFilter);
  }),[kycList,kycSearch,kycFilter]);

  const filteredUsers = useMemo(()=>userList.filter(u=>{
    const q=userSearch.toLowerCase();
    return !q||(u.email||"").toLowerCase().includes(q)||(u.displayName||"").toLowerCase().includes(q);
  }),[userList,userSearch]);

  async function saveTxStatus() {
    if (!selTx||!txNewStatus||txNewStatus===selTx.status) return;
    setTxSaving(true);
    try {
      await updateDoc(doc(db,"transactions",selTx.id),{status:txNewStatus,updatedAt:serverTimestamp()});
      setTxList(p=>p.map(t=>t.id===selTx.id?{...t,status:txNewStatus}:t));
      setSelTx(s=>({...s,status:txNewStatus}));
      showToast("Status updated!");
    } catch(e){ showToast("Failed: "+e.message,"err"); }
    setTxSaving(false);
  }

  async function saveKycStatus(status) {
    if (!selKyc) return;
    setKycSaving(true);
    try {
      await updateDoc(doc(db,"kyc_submissions",selKyc.id),{status,adminNote:kycNote,reviewedAt:serverTimestamp(),reviewedBy:user.email});
      setKycList(p=>p.map(k=>k.id===selKyc.id?{...k,status,adminNote:kycNote}:k));
      setSelKyc(s=>({...s,status,adminNote:kycNote}));
      showToast(status==="approved"?"KYC Approved!":"KYC Rejected.");
    } catch(e){ showToast("Failed: "+e.message,"err"); }
    setKycSaving(false);
  }

  async function saveSettings() {
    setStSaving(true);
    try {
      await setDoc(doc(db,"adminSettings","paymentDetails"),settings);
      setStMsg("✅ Saved!"); setTimeout(()=>setStMsg(""),3000);
    } catch(e){ setStMsg("❌ Failed."); }
    setStSaving(false);
  }

  if (loading) return <div className="adm-loading"><div className="adm-spin" /><p>Loading admin panel…</p></div>;

  return (
    <div className={`adm-root${sidebar?"":" adm-root--slim"}`}>
      {toast && <div className={`adm-toast adm-toast--${toast.type}`}>{toast.type==="ok"?<CheckCircle size={14}/>:<AlertCircle size={14}/>} {toast.msg}</div>}

      {/* SIDEBAR */}
      <aside className="adm-side">
        <div className="adm-side__top">
          <div className="adm-side__brand">
            <span className="adm-side__logo">⚙</span>
            {sidebar && <div className="adm-side__bt"><strong>Admin</strong><span>INR 2 USD</span></div>}
          </div>
          <button className="adm-side__tog" onClick={()=>setSidebar(v=>!v)}>{sidebar?<ChevronLeft size={16}/>:<Menu size={16}/>}</button>
        </div>
        <nav className="adm-side__nav">
          {[
            {id:"overview",    label:"Overview",       Icon:LayoutDashboard, badge:0},
            {id:"transactions",label:"Transactions",   Icon:Activity,        badge:stats.pending},
            {id:"kyc",         label:"KYC Review",     Icon:Shield,          badge:stats.kycPending},
            {id:"users",       label:"Users",          Icon:Users,           badge:0},
            {id:"settings",    label:"Settings",       Icon:Settings,        badge:0},
          ].map(item=>(
            <button key={item.id} className={`adm-nav${tab===item.id?" adm-nav--on":""}`} onClick={()=>setTab(item.id)} title={!sidebar?item.label:""}>
              <item.Icon size={17}/>
              {sidebar && <span>{item.label}</span>}
              {item.badge>0 && <span className="adm-nav__pill">{item.badge}</span>}
            </button>
          ))}
        </nav>
        <div className="adm-side__foot">
          {sidebar && <div className="adm-side__user"><div className="adm-side__av">{user?.email?.charAt(0)?.toUpperCase()}</div><div><strong>Admin</strong><span>{user?.email}</span></div></div>}
          <Link to="/" className="adm-side__exit" title="Back to site"><LogOut size={14}/>{sidebar&&<span>Back to site</span>}</Link>
        </div>
      </aside>

      {/* MAIN */}
      <main className="adm-main">

        {/* OVERVIEW */}
        {tab==="overview" && (
          <div className="adm-panel">
            <div className="adm-phead"><div><h1>Overview</h1><p>Welcome, {user?.email}</p></div><button className="adm-rbtn" onClick={loadAll}><RefreshCw size={14}/> Refresh</button></div>
            <div className="adm-stats">
              {[
                {label:"Total Transactions",   val:stats.totalTx,    color:"pink",   Icon:Activity},
                {label:"Completed",            val:stats.completed,   color:"green",  Icon:CheckCircle},
                {label:"Pending / Processing", val:stats.pending,     color:"amber",  Icon:Clock},
                {label:"Rejected",             val:stats.rejected,    color:"red",    Icon:XCircle},
                {label:"KYC Pending",          val:stats.kycPending,  color:"indigo", Icon:Shield},
                {label:"KYC Approved",         val:stats.kycApproved, color:"teal",   Icon:CheckCircle},
                {label:"Total Users",          val:stats.totalUsers,  color:"purple", Icon:Users},
              ].map(s=>(
                <div key={s.label} className={`adm-stat adm-stat--${s.color}`}>
                  <div className="adm-stat__ic"><s.Icon size={20}/></div>
                  <div><span>{s.label}</span><strong>{s.val}</strong></div>
                </div>
              ))}
            </div>
            <div className="adm-sec">
              <div className="adm-sec__head"><h2>Recent Transactions</h2><button className="adm-lbtn" onClick={()=>setTab("transactions")}>View all →</button></div>
              <div className="adm-tbl-wrap">
                <table className="adm-tbl">
                  <thead><tr><th>ID</th><th>User</th><th>Direction</th><th>Status</th><th>Date</th><th></th></tr></thead>
                  <tbody>
                    {txList.slice(0,8).map(t=>(
                      <tr key={t.id}>
                        <td><span className="adm-tid">#{t.exchangeId||t.id}</span></td>
                        <td><span className="adm-em">{t.email}</span></td>
                        <td><DirBadge dir={t.direction}/></td>
                        <td><Badge status={t.status}/></td>
                        <td><span className="adm-dt">{fmtDate(t.createdAt)}</span></td>
                        <td><button className="adm-eye" onClick={()=>{setSelTx(t);setTxNewStatus(t.status);setTab("transactions");}}><Eye size={13}/></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {stats.kycPending>0 && (
              <div className="adm-sec" style={{marginTop:24}}>
                <div className="adm-sec__head"><h2>Pending KYC</h2><button className="adm-lbtn" onClick={()=>setTab("kyc")}>Review all →</button></div>
                {kycList.filter(k=>k.status==="pending").slice(0,5).map(k=>(
                  <div key={k.id} className="adm-krow" onClick={()=>{setSelKyc(k);setKycNote(k.adminNote||"");setTab("kyc");}}>
                    <div className="adm-krow__av">{(k.fullName||k.email||"?").charAt(0).toUpperCase()}</div>
                    <div className="adm-krow__info"><strong>{k.fullName||"No name"}</strong><span>{k.email}</span></div>
                    <span className="adm-dt">{fmtDate(k.submittedAt)}</span>
                    <Badge status={k.status} type="kyc"/>
                    <ChevronRight size={14} style={{color:"#cbd5e1"}}/>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TRANSACTIONS */}
        {tab==="transactions" && (
          <div className="adm-panel">
            <div className="adm-phead"><div><h1>Transactions <span className="adm-cnt">{filteredTx.length}</span></h1><p>Manage all exchange transactions</p></div><button className="adm-rbtn" onClick={loadAll}><RefreshCw size={14}/> Refresh</button></div>
            <div className="adm-filters">
              <label className="adm-sw"><Search size={13}/><input className="adm-si" placeholder="Search ID or email…" value={txSearch} onChange={e=>setTxSearch(e.target.value)}/></label>
              <select className="adm-sel" value={txFilter} onChange={e=>setTxFilter(e.target.value)}>
                <option value="all">All Status</option>
                <option value="verification-pending">Verifying</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="adm-tbl-wrap">
              <table className="adm-tbl">
                <thead><tr><th>ID</th><th>User</th><th>Direction</th><th>Sends</th><th>Receives</th><th>Reference</th><th>Status</th><th>Date</th><th></th></tr></thead>
                <tbody>
                  {filteredTx.map(t=>{
                    const send=t.sendingDetails?.find(x=>x.label==="Amount")?.value||"—";
                    const recv=t.receivingDetails?.find(x=>x.label==="Amount")?.value||"—";
                    return (
                      <tr key={t.id}>
                        <td><span className="adm-tid">#{t.exchangeId||t.id}</span></td>
                        <td><span className="adm-em">{t.email}</span></td>
                        <td><DirBadge dir={t.direction} short/></td>
                        <td><span className="adm-amt">{send}</span></td>
                        <td><span className="adm-amt">{recv}</span></td>
                        <td><span className="adm-ref">{t.paymentReference?t.paymentReference.substring(0,14)+(t.paymentReference.length>14?"…":""):<em>—</em>}</span></td>
                        <td><Badge status={t.status}/></td>
                        <td><span className="adm-dt">{fmtDate(t.createdAt)}</span></td>
                        <td><button className="adm-eye" onClick={()=>{setSelTx(t);setTxNewStatus(t.status);}}><Eye size={13}/></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredTx.length===0 && <div className="adm-empty"><Wallet size={32}/><p>No transactions found</p></div>}
            </div>

            {/* TX MODAL */}
            {selTx && (
              <div className="adm-ov" onClick={()=>setSelTx(null)}>
                <div className="adm-modal adm-modal--lg" onClick={e=>e.stopPropagation()}>
                  <div className="adm-mhead">
                    <div><h2>Transaction #{selTx.exchangeId||selTx.id}</h2><p>{fmtDateTime(selTx.createdAt)}</p></div>
                    <button className="adm-mclose" onClick={()=>setSelTx(null)}><X size={17}/></button>
                  </div>
                  <div className="adm-mbody">
                    <div className="adm-mstatus"><span>Current status</span><Badge status={selTx.status}/></div>
                    <div className="adm-mgrid2">
                      <div className="adm-mbox adm-mbox--send"><h3>Sending</h3>{(selTx.sendingDetails||[]).map(r=><div key={r.label} className="adm-mr"><span>{r.label}</span><strong>{r.value}</strong></div>)}</div>
                      <div className="adm-mbox adm-mbox--recv"><h3>Receiving</h3>{(selTx.receivingDetails||[]).map(r=><div key={r.label} className="adm-mr"><span>{r.label}</span><strong>{r.value}</strong></div>)}</div>
                    </div>
                    <div className="adm-mbox">
                      <h3>Payment Info</h3>
                      <div className="adm-mr"><span>User Email</span><strong>{selTx.email}</strong></div>
                      <div className="adm-mr"><span>Payment Reference</span><strong className={!selTx.paymentReference?"adm-muted":""}>{selTx.paymentReference||"Not submitted yet"}</strong></div>
                      <div className="adm-mr"><span>Reference Type</span><strong>{selTx.referenceType||"—"}</strong></div>
                      <div className="adm-mr"><span>Submitted At</span><strong>{fmtDateTime(selTx.submittedAt)}</strong></div>
                    </div>
                    {selTx.recipient && (
                      <div className="adm-mbox adm-mbox--recip">
                        <h3>Recipient Account</h3>
                        <div className="adm-mr"><span>Type</span><strong style={{textTransform:"capitalize"}}>{selTx.recipient.type}</strong></div>
                        {selTx.recipient.name          && <div className="adm-mr"><span>Name</span><strong>{selTx.recipient.name}</strong></div>}
                        {selTx.recipient.account       && <div className="adm-mr"><span>Account No.</span><strong>{selTx.recipient.account}</strong></div>}
                        {selTx.recipient.accountNumber && <div className="adm-mr"><span>Account No.</span><strong>{selTx.recipient.accountNumber}</strong></div>}
                        {selTx.recipient.ifsc          && <div className="adm-mr"><span>IFSC</span><strong>{selTx.recipient.ifsc}</strong></div>}
                        {selTx.recipient.upiId         && <div className="adm-mr"><span>UPI ID</span><strong>{selTx.recipient.upiId}</strong></div>}
                        {selTx.recipient.walletAddress && <div className="adm-mr"><span>Wallet</span><strong style={{wordBreak:"break-all"}}>{selTx.recipient.walletAddress}</strong></div>}
                        {selTx.recipient.nickname      && <div className="adm-mr"><span>Nickname</span><strong>{selTx.recipient.nickname}</strong></div>}
                        {selTx.recipient.value         && <div className="adm-mr"><span>Value</span><strong>{selTx.recipient.value}</strong></div>}
                      </div>
                    )}
                    <div className="adm-mbox adm-mbox--action">
                      <h3>Update Status</h3>
                      <div className="adm-status-row">
                        <select className="adm-sel adm-sel--full" value={txNewStatus} onChange={e=>setTxNewStatus(e.target.value)}>
                          <option value="verification-pending">Verification Pending</option>
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="completed">✅ Mark as Completed</option>
                          <option value="rejected">❌ Mark as Rejected</option>
                        </select>
                        <button className={`adm-btn ${txNewStatus==="completed"?"adm-btn--green":txNewStatus==="rejected"?"adm-btn--red":"adm-btn--primary"}`} onClick={saveTxStatus} disabled={txSaving||txNewStatus===selTx.status}>{txSaving?"Saving…":"Update Status"}</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* KYC */}
        {tab==="kyc" && (
          <div className="adm-panel">
            <div className="adm-phead"><div><h1>KYC Review <span className="adm-cnt">{filteredKyc.length}</span></h1><p>Approve or reject identity submissions</p></div><button className="adm-rbtn" onClick={loadAll}><RefreshCw size={14}/> Refresh</button></div>
            <div className="adm-filters">
              <label className="adm-sw"><Search size={13}/><input className="adm-si" placeholder="Search name or email…" value={kycSearch} onChange={e=>setKycSearch(e.target.value)}/></label>
              <select className="adm-sel" value={kycFilter} onChange={e=>setKycFilter(e.target.value)}>
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="adm-kyc-list">
              {filteredKyc.map(k=>(
                <div key={k.id} className="adm-kcard" onClick={()=>{setSelKyc(k);setKycNote(k.adminNote||"");}}>
                  <div className="adm-kcard__av">{(k.fullName||k.email||"?").charAt(0).toUpperCase()}</div>
                  <div className="adm-kcard__info"><strong>{k.fullName||"No name"}</strong><span>{k.email}</span><small>{fmtDate(k.submittedAt)}</small></div>
                  <div className="adm-kcard__right"><Badge status={k.status} type="kyc"/><ChevronRight size={15} style={{color:"#cbd5e1"}}/></div>
                </div>
              ))}
              {filteredKyc.length===0 && <div className="adm-empty"><Shield size={32}/><p>No KYC submissions</p></div>}
            </div>

            {/* KYC MODAL */}
            {selKyc && (
              <div className="adm-ov" onClick={()=>setSelKyc(null)}>
                <div className="adm-modal adm-modal--kyc" onClick={e=>e.stopPropagation()}>
                  <div className="adm-mhead">
                    <div><h2>{selKyc.fullName||selKyc.email}</h2><p>Submitted: {fmtDateTime(selKyc.submittedAt)}</p></div>
                    <button className="adm-mclose" onClick={()=>setSelKyc(null)}><X size={17}/></button>
                  </div>
                  <div className="adm-mbody">
                    <div className="adm-mbox">
                      <h3>Personal Details</h3>
                      <div className="adm-mr"><span>Full Name</span><strong>{selKyc.fullName||"—"}</strong></div>
                      <div className="adm-mr"><span>Email</span><strong>{selKyc.email}</strong></div>
                      <div className="adm-mr"><span>Date of Birth</span><strong>{selKyc.dob||"—"}</strong></div>
                      <div className="adm-mr"><span>Address</span><strong>{selKyc.address||"—"}</strong></div>
                      <div className="adm-mr"><span>Current Status</span><Badge status={selKyc.status} type="kyc"/></div>
                      {selKyc.reviewedAt && <div className="adm-mr"><span>Reviewed At</span><strong>{fmtDateTime(selKyc.reviewedAt)}</strong></div>}
                      {selKyc.reviewedBy && <div className="adm-mr"><span>Reviewed By</span><strong>{selKyc.reviewedBy}</strong></div>}
                      {selKyc.adminNote  && <div className="adm-mr"><span>Previous Note</span><strong>{selKyc.adminNote}</strong></div>}
                    </div>
                    <div className="adm-mbox">
                      <h3>Documents</h3>
                      <div className="adm-docs-grid">
                        {[
                          {label:"Aadhar Front", url:selKyc.aadharFrontUrl||selKyc.aadharUrl},
                          {label:"Aadhar Back",  url:selKyc.aadharBackUrl},
                          {label:"PAN Card",     url:selKyc.panUrl},
                          {label:"Live Selfie",  url:selKyc.selfieUrl, mirror:true},
                        ].map(d=>(
                          <div key={d.label} className="adm-doc">
                            <span className="adm-doc__lbl">{d.label}</span>
                            {d.url
                              ? <div className="adm-doc__wrap" onClick={()=>setImgView({url:d.url,label:d.label})}><img src={d.url} alt={d.label} style={d.mirror?{transform:"scaleX(-1)"}:{}}/><div className="adm-doc__ov"><Eye size={15}/> View</div></div>
                              : <div className="adm-doc__miss">Not uploaded</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="adm-mbox adm-mbox--action">
                      <h3>Decision <span style={{fontWeight:400,color:"#94a3b8",fontSize:".8em"}}>(note shown to user on rejection)</span></h3>
                      <textarea className="adm-ta" value={kycNote} onChange={e=>setKycNote(e.target.value)} placeholder="Add a note for the user (optional)…" rows={3}/>
                      <div className="adm-kyc-btns">
                        <button className="adm-btn adm-btn--green adm-btn--lg" onClick={()=>saveKycStatus("approved")} disabled={kycSaving||selKyc.status==="approved"}><CheckCircle size={16}/>{selKyc.status==="approved"?"Already Approved":"Approve KYC"}</button>
                        <button className="adm-btn adm-btn--red adm-btn--lg"   onClick={()=>saveKycStatus("rejected")} disabled={kycSaving||selKyc.status==="rejected"}><XCircle size={16}/>{selKyc.status==="rejected"?"Already Rejected":"Reject KYC"}</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {imgView && <ImgViewer url={imgView.url} label={imgView.label} onClose={()=>setImgView(null)}/>}
          </div>
        )}

        {/* USERS */}
        {tab==="users" && (
          <div className="adm-panel">
            <div className="adm-phead"><div><h1>Users <span className="adm-cnt">{filteredUsers.length}</span></h1><p>All registered platform users</p></div><button className="adm-rbtn" onClick={loadAll}><RefreshCw size={14}/> Refresh</button></div>
            <div className="adm-filters"><label className="adm-sw"><Search size={13}/><input className="adm-si" placeholder="Search name or email…" value={userSearch} onChange={e=>setUserSearch(e.target.value)}/></label></div>
            <div className="adm-tbl-wrap">
              <table className="adm-tbl">
                <thead><tr><th>User</th><th>Email</th><th>Phone</th><th>City</th><th>Country</th><th>KYC</th><th>Transactions</th></tr></thead>
                <tbody>
                  {filteredUsers.map(u=>{
                    const kyc   = kycList.find(k=>k.uid===u.id||k.email===u.email);
                    const txCnt = txList.filter(t=>t.email===u.email||t.uid===u.id).length;
                    return (
                      <tr key={u.id}>
                        <td><div style={{display:"flex",alignItems:"center",gap:10}}><div className="adm-uav">{(u.displayName||u.email||"?").charAt(0).toUpperCase()}</div><span style={{fontWeight:600,color:"var(--color-text-primary)",fontSize:".87rem"}}>{u.displayName||<em style={{color:"#94a3b8",fontWeight:400}}>No name</em>}</span></div></td>
                        <td><span className="adm-em">{u.email}</span></td>
                        <td><span className="adm-muted">{u.phone||"—"}</span></td>
                        <td>{u.city||"—"}</td>
                        <td>{u.country||"—"}</td>
                        <td>{kyc?<Badge status={kyc.status} type="kyc"/>:<span className="ab" style={{color:"#94a3b8",background:"rgba(148,163,184,.1)"}}>No KYC</span>}</td>
                        <td><span className="adm-txcnt">{txCnt}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredUsers.length===0 && <div className="adm-empty"><Users size={32}/><p>No users found</p></div>}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab==="settings" && (
          <div className="adm-panel">
            <div className="adm-phead"><div><h1>Payment Settings</h1><p>Configure where users send payments</p></div><button className="adm-btn adm-btn--primary" onClick={saveSettings} disabled={stSaving}><Save size={14}/> {stSaving?"Saving…":"Save All"}</button></div>
            {stMsg && <div className={`adm-stmsg${stMsg.startsWith("❌")?" adm-stmsg--err":""}`}>{stMsg}</div>}
            <div className="adm-scard"><div className="adm-scard__head"><span>🏦</span><div><h2>Bank Account</h2><p>INR destination for Fiat → Crypto</p></div></div>
              <div className="adm-sgrid">
                {[["holderName","Account Holder Name","INR 2 USD Ltd."],["name","Bank Name","State Bank of India"],["accountNumber","Account Number","123456789012"],["ifsc","IFSC Code","SBIN0001234"]].map(([k,l,p])=>(
                  <div key={k} className="adm-sf"><label>{l}</label><input className="adm-inp" value={settings.bank?.[k]||""} onChange={e=>setSettings(s=>({...s,bank:{...s.bank,[k]:e.target.value}}))} placeholder={p}/></div>
                ))}
              </div>
            </div>
            <div className="adm-scard"><div className="adm-scard__head"><span>⚡</span><div><h2>UPI</h2><p>Alternative INR payment</p></div></div>
              <div className="adm-sgrid adm-sgrid--1"><div className="adm-sf"><label>UPI ID</label><input className="adm-inp" value={settings.upi?.upiId||""} onChange={e=>setSettings(s=>({...s,upi:{...s.upi,upiId:e.target.value}}))} placeholder="inr2usd@okaxis"/></div></div>
            </div>
            <div className="adm-scard"><div className="adm-scard__head"><span>₿</span><div><h2>USDT Wallets</h2><p>Users send USDT here for Crypto → Fiat</p></div></div>
              <div className="adm-sgrid">
                {["TRC20","BEP20","ERC20"].map(net=>(
                  <div key={net} className="adm-sf"><label>USDT — {net}</label><input className="adm-inp adm-inp--mono" value={settings.crypto?.usdt?.[net]||""} onChange={e=>setSettings(s=>({...s,crypto:{...s.crypto,usdt:{...(s.crypto?.usdt||{}),[net]:e.target.value}}}))} placeholder={`${net} wallet address`}/></div>
                ))}
              </div>
            </div>
            <div className="adm-scard"><div className="adm-scard__head"><span>📈</span><div><h2>Exchange Rate</h2><p>USDT → INR rate shown to users</p></div></div>
              <div className="adm-sgrid adm-sgrid--1"><div className="adm-sf"><label>1 USDT = ___ INR</label><input className="adm-inp" type="number" value={settings.rates?.usdt_inr||86} onChange={e=>setSettings(s=>({...s,rates:{...s.rates,usdt_inr:parseFloat(e.target.value)}}))} placeholder="86"/></div></div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}