import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { db, storage } from "../../firebase/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import {
  User, Calendar, MapPin, Upload, CheckCircle,
  Clock, AlertCircle, ShieldCheck, X, ArrowRight,
  FileText, CreditCard, Loader, Camera, RefreshCw,
} from "lucide-react";
import "./KYCPage.css";

/* ─────────────────────────────────────
   FILE UPLOAD BOX
───────────────────────────────────── */
function FileBox({ label, sublabel, icon: Icon, file, onFile, preview }) {
  const inputRef = useRef();
  return (
    <div className="kycp-doc-field">
      <div className="kycp-doc-label">
        <Icon size={14} />
        <div>
          <strong>{label}</strong>
          {sublabel && <span>{sublabel}</span>}
        </div>
      </div>

      {preview ? (
        <div className="kycp-doc-preview">
          <img src={preview} alt={label} />
          <div className="kycp-doc-preview__bar">
            <span><CheckCircle size={13} /> {file?.name}</span>
            <button type="button" className="kycp-doc-remove"
              onClick={() => { onFile(null); }}>
              <X size={13} /> Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="kycp-upload-box" onClick={() => inputRef.current?.click()}>
          <div className="kycp-upload-box__icon"><Upload size={20} /></div>
          <p>Click to upload</p>
          <small>JPG / PNG · max 5 MB</small>
        </div>
      )}

      <input ref={inputRef} type="file" accept="image/*" hidden
        onChange={e => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 5 * 1024 * 1024) { alert("File too large. Max 5 MB."); return; }
          onFile(f);
        }}
      />
    </div>
  );
}

/* ─────────────────────────────────────
   SELFIE — CAMERA + FILE UPLOAD FALLBACK
───────────────────────────────────── */
function SelfieCapture({ selfieFile, selfiePreview, onCapture }) {
  const videoRef  = useRef();
  const canvasRef = useRef();
  const fileRef   = useRef();
  const streamRef = useRef(null);

  const [mode,      setMode]      = useState("choose"); // "choose" | "camera" | "upload"
  const [active,    setActive]    = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [camError,  setCamError]  = useState("");

  async function startCamera() {
    setCamError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setActive(true);
      setMode("camera");
    } catch {
      setCamError("Camera access denied or no camera found. Please upload a photo instead.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setActive(false);
    setCountdown(null);
    setMode("choose");
  }

  function startCountdown() {
    let n = 3;
    setCountdown(n);
    const t = setInterval(() => {
      n--;
      if (n === 0) { clearInterval(t); setCountdown(null); capture(); }
      else setCountdown(n);
    }, 1000);
  }

  function capture() {
    const v = videoRef.current;
    const c = canvasRef.current;
    c.width  = v.videoWidth  || 640;
    c.height = v.videoHeight || 480;
    c.getContext("2d").drawImage(v, 0, 0);
    c.toBlob(blob => {
      const file = new File([blob], "selfie.jpg", { type: "image/jpeg" });
      onCapture(file, c.toDataURL("image/jpeg", 0.85));
      stopCamera();
    }, "image/jpeg", 0.85);
  }

  function handleFileUpload(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { alert("File too large. Max 5 MB."); return; }
    const reader = new FileReader();
    reader.onload = ev => onCapture(f, ev.target.result);
    reader.readAsDataURL(f);
  }

  function reset() {
    onCapture(null, null);
    setMode("choose");
    setCamError("");
  }

  useEffect(() => () => stopCamera(), []);

  return (
    <div className="kycp-doc-field">
      <div className="kycp-doc-label">
        <Camera size={14} />
        <div>
          <strong>Selfie Photo</strong>
          <span>Take a live photo or upload a clear photo of your face</span>
        </div>
      </div>

      {/* ── captured / uploaded preview ── */}
      {selfiePreview && (
        <div className="kycp-doc-preview">
          <img src={selfiePreview} alt="Selfie" />
          <div className="kycp-doc-preview__bar">
            <span><CheckCircle size={13} /> {selfieFile?.name || "Selfie captured"}</span>
            <button type="button" className="kycp-doc-remove" onClick={reset}>
              <RefreshCw size={13} /> Retake
            </button>
          </div>
        </div>
      )}

      {/* ── choose mode ── */}
      {!selfiePreview && mode === "choose" && (
        <div className="kycp-selfie-choose">
          <button type="button" className="kycp-selfie-opt" onClick={startCamera}>
            <div className="kycp-upload-box__icon kycp-upload-box__icon--cam"><Camera size={22} /></div>
            <strong>Use Camera</strong>
            <small>Take a live photo using your front camera</small>
          </button>
          <div className="kycp-selfie-or">or</div>
          <button type="button" className="kycp-selfie-opt" onClick={() => { setMode("upload"); fileRef.current?.click(); }}>
            <div className="kycp-upload-box__icon"><Upload size={22} /></div>
            <strong>Upload Photo</strong>
            <small>No camera? Upload a clear photo of your face · JPG / PNG · max 5 MB</small>
          </button>
        </div>
      )}

      {/* ── camera live ── */}
      {mode === "camera" && active && (
        <div className="kycp-camera-wrap">
          <video ref={videoRef} className="kycp-video" autoPlay playsInline muted />
          {countdown !== null && <div className="kycp-countdown">{countdown}</div>}
          <div className="kycp-cam-controls">
            <button type="button" className="kycp-snap-btn"
              onClick={startCountdown} disabled={countdown !== null}>
              <Camera size={18} />
              {countdown !== null ? `Taking in ${countdown}…` : "Take Photo"}
            </button>
            <button type="button" className="kycp-cancel-cam" onClick={stopCamera}>
              <X size={13} /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* hidden file input for upload mode */}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFileUpload} />

      {camError && (
        <div className="kycp-cam-err-box">
          <p className="kycp-cam-err"><AlertCircle size={13} /> {camError}</p>
          <button type="button" className="kycp-btn kycp-btn--ghost kycp-btn--sm"
            onClick={() => { setCamError(""); setMode("upload"); fileRef.current?.click(); }}>
            <Upload size={13} /> Upload Photo Instead
          </button>
        </div>
      )}

      <canvas ref={canvasRef} hidden />
    </div>
  );
}

/* ─────────────────────────────────────
   STEP INDICATOR
───────────────────────────────────── */
function StepBar({ step }) {
  const steps = ["Personal Details", "Documents", "Live Selfie", "Review"];
  return (
    <div className="kycp-stepbar">
      {steps.map((s, i) => (
        <div key={s} className={`kycp-step ${i + 1 === step ? "kycp-step--active" : i + 1 < step ? "kycp-step--done" : ""}`}>
          <div className="kycp-step__dot">
            {i + 1 < step ? <CheckCircle size={14} /> : <span>{i + 1}</span>}
          </div>
          <span className="kycp-step__label">{s}</span>
          {i < steps.length - 1 && <div className="kycp-step__line" />}
        </div>
      ))}
    </div>
  );
}

/* ═════════════════════════════════════
   MAIN
═════════════════════════════════════  */
export default function KYCPage() {
  const { user } = useAuth();
  const navigate  = useNavigate();

  const [pageState, setPageState] = useState("loading");
  const [kycData,   setKycData]   = useState(null);
  const [step,      setStep]      = useState(1);

  /* personal */
  const [fullName, setFullName] = useState("");
  const [dob,      setDob]      = useState("");
  const [address,  setAddress]  = useState("");

  /* docs */
  const [aadharFront,        setAadharFront]        = useState(null);
  const [aadharFrontPreview, setAadharFrontPreview] = useState(null);
  const [aadharBack,         setAadharBack]          = useState(null);
  const [aadharBackPreview,  setAadharBackPreview]  = useState(null);
  const [panCard,            setPanCard]            = useState(null);
  const [panCardPreview,     setPanCardPreview]     = useState(null);

  /* selfie */
  const [selfieFile,    setSelfieFile]    = useState(null);
  const [selfiePreview, setSelfiePreview] = useState(null);

  /* ui */
  const [uploading, setUploading] = useState(false);
  const [progress,  setProgress]  = useState("");
  const [error,     setError]     = useState("");

  /* ── load existing KYC ── */
  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    load();
  }, [user]);

  async function load() {
    try {
      const snap = await getDoc(doc(db, "kyc_submissions", user.uid));
      if (snap.exists()) {
        const data = snap.data();
        setKycData(data);
        setFullName(data.fullName || "");
        setDob(data.dob || "");
        setAddress(data.address || "");
        setPageState(
          data.status === "approved" ? "approved" :
          data.status === "rejected" ? "rejected" : "pending"
        );
      } else {
        setFullName(user.displayName || "");
        setPageState("form");
      }
    } catch (e) { console.error(e); setPageState("form"); }
  }

  /* ── file preview helper ── */
  function makePreview(file, setPreview) {
    if (!file) { setPreview(null); return; }
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target.result);
    reader.readAsDataURL(file);
  }

  function setDoc1(f) { setAadharFront(f); makePreview(f, setAadharFrontPreview); }
  function setDoc2(f) { setAadharBack(f);  makePreview(f, setAadharBackPreview);  }
  function setDoc3(f) { setPanCard(f);     makePreview(f, setPanCardPreview);     }

  /* ── step validation ── */
  function validateStep1() {
    if (!fullName.trim()) { setError("Please enter your full name."); return false; }
    if (!dob)             { setError("Please enter your date of birth."); return false; }
    if (!address.trim())  { setError("Please enter your address."); return false; }
    return true;
  }
  function validateStep2() {
    if (!aadharFront) { setError("Please upload Aadhar card front."); return false; }
    if (!aadharBack)  { setError("Please upload Aadhar card back."); return false; }
    if (!panCard)     { setError("Please upload your PAN card."); return false; }
    return true;
  }
  function validateStep3() {
    if (!selfieFile) { setError("Please take a selfie or upload a photo."); return false; }
    return true;
  }

  function nextStep() {
    setError("");
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;
    setStep(s => s + 1);
  }
  function prevStep() { setError(""); setStep(s => s - 1); }

  /* ── upload helper ── */
  async function uploadFile(file, name) {
    const r = ref(storage, `kyc/${user.uid}/${name}_${Date.now()}.jpg`);
    await uploadBytes(r, file);
    return getDownloadURL(r);
  }

  /* ── final submit ── */
  async function handleSubmit() {
    setError("");
    setUploading(true);
    try {
      setProgress("Uploading Aadhar front…");
      const aadharFrontUrl = await uploadFile(aadharFront, "aadhar_front");

      setProgress("Uploading Aadhar back…");
      const aadharBackUrl = await uploadFile(aadharBack, "aadhar_back");

      setProgress("Uploading PAN card…");
      const panUrl = await uploadFile(panCard, "pan");

      setProgress("Uploading selfie…");
      const selfieUrl = await uploadFile(selfieFile, "selfie");

      setProgress("Saving your details…");
      const payload = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || "",
        fullName: fullName.trim(),
        dob,
        address: address.trim(),
        aadharFrontUrl,
        aadharBackUrl,
        panUrl,
        selfieUrl,
        status: "pending",
        submittedAt: serverTimestamp(),
        reviewedAt: null,
        adminNote: "",
      };
      await setDoc(doc(db, "kyc_submissions", user.uid), payload);
      setKycData(payload);
      setPageState("pending");
    } catch (err) {
      console.error(err);
      setError("Upload failed: " + (err.message || "Please try again."));
    } finally {
      setUploading(false);
      setProgress("");
    }
  }

  /* ══════════════════════════════
     RENDER: LOADING
  ══════════════════════════════ */
  if (pageState === "loading") {
    return <div className="kycp-loading"><div className="kycp-spinner kycp-spinner--lg" /></div>;
  }

  /* ══════════════════════════════
     RENDER: APPROVED ✅
  ══════════════════════════════ */
  if (pageState === "approved") {
    return (
      <div className="kycp-wrap">
        <div className="kycp-verified-card">
          <div className="kycp-verified-icon"><ShieldCheck size={52} /></div>
          <div className="kycp-verified-pill">✅ KYC Approved</div>
          <h1>You're Verified!</h1>
          <p>Your identity has been confirmed by our compliance team.<br />You now have full access to trade on GRECKO exchange.</p>
          <div className="kycp-verified-info">
            <div className="kycp-vrow"><span>Name</span><strong>{kycData?.fullName}</strong></div>
            <div className="kycp-vrow"><span>Date of Birth</span><strong>{kycData?.dob}</strong></div>
            <div className="kycp-vrow"><span>Documents</span>
              <strong><CheckCircle size={13} /> Aadhar, PAN &amp; Selfie verified</strong>
            </div>
          </div>
          <Link to="/" className="kycp-btn kycp-btn--primary kycp-btn--full">
            Start Trading Now <ArrowRight size={16} />
          </Link>
          <Link to="/dashboard" className="kycp-btn kycp-btn--ghost kycp-btn--full" style={{ marginTop: 10 }}>
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  /* ══════════════════════════════
     RENDER: PENDING ⏳
  ══════════════════════════════ */
  if (pageState === "pending") {
    return (
      <div className="kycp-wrap">
        <div className="kycp-status-card">
          <div className="kycp-status-icon"><Clock size={40} /></div>
          <h1>KYC Under Verification</h1>
          <p>Your documents are being reviewed by our compliance team. Exchange access will be unlocked once verified.</p>
          <p className="kycp-eta">⏱ Typically takes 24–48 hours</p>
          <div className="kycp-submitted-docs">
            {[
              "Aadhar Card Front",
              "Aadhar Card Back",
              "PAN Card",
              "Selfie Photo",
            ].map(d => (
              <div key={d} className="kycp-submitted-docs__item">
                <CheckCircle size={14} /> {d} — Submitted
              </div>
            ))}
          </div>
          <div className="kycp-status-actions">
            <Link to="/" className="kycp-btn kycp-btn--ghost">Back to Home</Link>
            <Link to="/dashboard" className="kycp-btn kycp-btn--primary">Go to Dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  /* ══════════════════════════════
     RENDER: FORM (new / rejected)
  ══════════════════════════════ */
  return (
    <div className="kycp-wrap">
      <div className="kycp-page-header">
        <span className="kycp-header-pill">🔒 IDENTITY VERIFICATION</span>
        <h1>KYC Verification</h1>
        <p>Complete your KYC to unlock full exchange access.</p>
      </div>

      {pageState === "rejected" && (
        <div className="kycp-rejected-banner">
          <AlertCircle size={16} />
          <div>
            <strong>Your previous KYC was rejected.</strong>
            {kycData?.adminNote && <> Reason: <em>{kycData.adminNote}</em>.</>}
            {" "}Please resubmit with clear, valid documents.
          </div>
        </div>
      )}

      <div className="kycp-form-card">
        <StepBar step={step} />

        {error && (
          <div className="kycp-error"><AlertCircle size={15} /> {error}</div>
        )}

        {/* ── STEP 1: Personal Details ── */}
        {step === 1 && (
          <div className="kycp-section">
            <h2 className="kycp-section-title"><User size={16} /> Personal Details</h2>

            <div className="kycp-field">
              <label>Full Name</label>
              <input className="kycp-input" value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Enter your full name as on Aadhar" />
            </div>

            <div className="kycp-field">
              <label>Date of Birth</label>
              <input className="kycp-input" type="date" value={dob}
                onChange={e => setDob(e.target.value)}
                max={new Date().toISOString().split("T")[0]} />
            </div>

            <div className="kycp-field">
              <label>Full Address</label>
              <textarea className="kycp-input kycp-textarea" value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="House no., Street, City, State, Pincode" rows={3} />
            </div>
          </div>
        )}

        {/* ── STEP 2: Documents ── */}
        {step === 2 && (
          <div className="kycp-section">
            <h2 className="kycp-section-title"><FileText size={16} /> Upload Documents</h2>
            <p className="kycp-section-hint">Upload clear, readable images. Front-side only for PAN. JPG / PNG, max 5 MB each.</p>

            <div className="kycp-docs-list">
              <FileBox label="Aadhar Card — Front" sublabel="Clear photo of front side" icon={FileText}
                file={aadharFront} onFile={setDoc1} preview={aadharFrontPreview} />
              <FileBox label="Aadhar Card — Back" sublabel="Clear photo of back side" icon={FileText}
                file={aadharBack} onFile={setDoc2} preview={aadharBackPreview} />
              <FileBox label="PAN Card" sublabel="Front side only" icon={CreditCard}
                file={panCard} onFile={setDoc3} preview={panCardPreview} />
            </div>
          </div>
        )}

        {/* ── STEP 3: Selfie ── */}
        {step === 3 && (
          <div className="kycp-section">
            <h2 className="kycp-section-title"><Camera size={16} /> Selfie Photo</h2>
            <p className="kycp-section-hint">
              Use your camera for a live photo, or upload a clear photo of your face if you don't have a camera.
            </p>
            <SelfieCapture
              selfieFile={selfieFile}
              selfiePreview={selfiePreview}
              onCapture={(f, p) => { setSelfieFile(f); setSelfiePreview(p); }}
            />
          </div>
        )}

        {/* ── STEP 4: Review & Submit ── */}
        {step === 4 && (
          <div className="kycp-section">
            <h2 className="kycp-section-title"><CheckCircle size={16} /> Review & Submit</h2>
            <p className="kycp-section-hint">Please confirm all details before submitting. You cannot change them after submission.</p>

            <div className="kycp-review-box">
              <h3>Personal Details</h3>
              <div className="kycp-review-row"><span>Full Name</span><strong>{fullName}</strong></div>
              <div className="kycp-review-row"><span>Date of Birth</span><strong>{dob}</strong></div>
              <div className="kycp-review-row"><span>Address</span><strong>{address}</strong></div>
            </div>

            <div className="kycp-review-box">
              <h3>Documents</h3>
              <div className="kycp-thumbs">
                {[
                  { label: "Aadhar Front", preview: aadharFrontPreview },
                  { label: "Aadhar Back",  preview: aadharBackPreview  },
                  { label: "PAN Card",     preview: panCardPreview     },
                  { label: "Selfie Photo", preview: selfiePreview      },
                ].map(t => (
                  <div key={t.label} className="kycp-thumb">
                    {t.preview
                      ? <img src={t.preview} alt={t.label} />
                      : <div className="kycp-thumb__empty">No image</div>
                    }
                    <span>{t.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {uploading && (
              <div className="kycp-progress">
                <Loader size={15} className="kycp-progress__spin" /> {progress}
              </div>
            )}

            <button className="kycp-btn kycp-btn--primary kycp-btn--full kycp-btn--lg"
              onClick={handleSubmit} disabled={uploading}>
              {uploading
                ? <><span className="kycp-spinner kycp-spinner--sm" /> Submitting…</>
                : pageState === "rejected" ? "Resubmit KYC" : "Submit KYC for Verification"
              }
            </button>

            <p className="kycp-privacy">
              🔒 Your documents are encrypted and stored securely. Used only for identity verification.
            </p>
          </div>
        )}

        {/* ── NAV BUTTONS ── */}
        <div className="kycp-nav">
          {step > 1 && !uploading && (
            <button type="button" className="kycp-btn kycp-btn--ghost" onClick={prevStep}>
              ← Back
            </button>
          )}
          {step < 4 && (
            <button type="button" className="kycp-btn kycp-btn--primary kycp-nav__next" onClick={nextStep}>
              Continue →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}