import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  doc,
  setDoc,
  collection,
  getDocs,
} from "firebase/firestore";

import {
  EXCHANGE_DIRECTION,
  formatAmount,
} from "../../data/exchangeConfig";

import { db } from "../../firebase/firebase";
import { useAuth } from "../../context/AuthContext";
import "./ExchangePreviewPage.css";

/* ---------- reusable ---------- */
function DetailSection({ title, rows, variant }) {
  return (
    <section className={`exchange-preview__detail-section exchange-preview__detail-section--${variant}`}>
      <h2 className="exchange-preview__detail-title">{title}</h2>
      <div className="exchange-preview__detail-list">
        {rows.map((row) => (
          <div key={row.label} className="exchange-preview__detail-row">
            <span className="exchange-preview__detail-label">{row.label}</span>
            <strong className="exchange-preview__detail-value">{row.value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- account card ---------- */
function AccountCard({ acc, isActive, onSelect }) {
  const subtitle =
    acc.type === "bank"
      ? acc.bankName
      : acc.type === "upi"
      ? acc.upiId
      : acc.network;

  return (
    <div
      className={`account-card ${isActive ? "active" : ""}`}
      onClick={() => onSelect(acc)}
    >
      <div className="account-card__icon">
        {acc.type === "upi" ? "⚡" : acc.type === "crypto" ? "₿" : "🏦"}
      </div>
      <div className="account-card__info">
        <strong className="account-card__name">{acc.nickname}</strong>
        <p className="account-card__sub">{subtitle}</p>
      </div>
      {acc.isDefault && <span className="badge">Default</span>}
      <div className={`account-card__check ${isActive ? "account-card__check--active" : ""}`}>
        {isActive && <span>✓</span>}
      </div>
    </div>
  );
}

/* ---------- main ---------- */
export default function ExchangePreviewPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const previewData = location.state?.exchange;

  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [requiredType, setRequiredType] = useState("bank");

  const [manualMode, setManualMode] = useState(false);
  const [manualValue, setManualValue] = useState("");

  // NEW: multi-field state for manual bank entry
  const [manualData, setManualData] = useState({
    name: "",
    account: "",
    confirmAccount: "",
    ifsc: "",
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!previewData) {
      navigate("/", { replace: true });
    }
  }, [previewData, navigate]);

  /* detect type */
  useEffect(() => {
    if (!previewData) return;

    const method =
      previewData.receivingDetails?.find(
        (x) => x.label === "Method"
      )?.value || "";

    let type = "bank";
    if (method.toLowerCase().includes("upi")) type = "upi";
    else if (method.toLowerCase().includes("bank")) type = "bank";
    else if (method.toLowerCase().includes("usdt")) type = "crypto";

    setRequiredType(type);
  }, [previewData]);

  /* load accounts */
  useEffect(() => {
    async function load() {
      if (!user) return;

      const snap = await getDocs(
        collection(db, "users", user.uid, "bankAccounts")
      );

      const data = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));

      setAccounts(data);
    }
    load();
  }, [user]);

  const filteredAccounts = accounts.filter(
    (a) => a.type === requiredType
  );

  /* default select */
  useEffect(() => {
    if (!accounts.length) return;

    const def = accounts.find(
      (a) => a.isDefault && a.type === requiredType
    );

    if (def) {
      setSelectedAccount(def);
      setManualMode(false);
    }
  }, [accounts, requiredType]);

  /* helpers for manualData fields */
  function handleManualDataChange(field, value) {
    if (field === "name") {
      // Allow only alphabets, spaces, and dots
      if (!/^[a-zA-Z .]*$/.test(value)) return;
    }

    if (field === "account" || field === "confirmAccount") {
      // Allow numbers only
      if (!/^\d*$/.test(value)) return;
    }

    if (field === "ifsc") {
      // Convert to uppercase automatically
      value = value.toUpperCase();
    }

    setManualData((prev) => ({ ...prev, [field]: value }));
  }

  /* confirm */
  async function handleConfirm(e) {
    e.preventDefault();

    // Bank manual mode: validate all fields
    if (manualMode && requiredType === "bank") {
      if (
        !manualData.name.trim() ||
        !manualData.account.trim() ||
        !manualData.confirmAccount.trim() ||
        !manualData.ifsc.trim()
      ) {
        alert("Please fill in all bank details.");
        return;
      }

      if (manualData.account !== manualData.confirmAccount) {
        alert("Account numbers do not match. Please re-enter.");
        return;
      }
    }

    // Non-bank manual mode: ensure manualValue is filled
    if (manualMode && requiredType !== "bank" && !manualValue.trim()) return;

    // Saved account mode: ensure account is selected
    if (!manualMode && !selectedAccount) return;

    try {
      setSaving(true);

      const exchangeId =
        (previewData.exchangeId || "EX" + Date.now())
          .replace("#", "")
          .trim();

      // Build recipient object based on mode + type
      let recipient;
      if (manualMode && requiredType === "bank") {
        recipient = {
          type: requiredType,
          name: manualData.name,
          account: manualData.account,
          ifsc: manualData.ifsc,
        };
      } else if (manualMode) {
        recipient = { type: requiredType, value: manualValue };
      } else {
        recipient = selectedAccount;
      }

      const transactionData = {
        uid: user?.uid,
        email: user?.email,
        exchangeId,
        direction: previewData.direction,
        sendingDetails: previewData.sendingDetails,
        receivingDetails: previewData.receivingDetails,
        summary: previewData.summary,
        recipient,
        status: "verification-pending",
        createdAt: new Date(),
      };

      await setDoc(doc(db, "transactions", exchangeId), transactionData);

      // Build recipientValue for navigation state
      let recipientValue;
      if (manualMode && requiredType === "bank") {
        recipientValue = `${manualData.name} - ${manualData.account}`;
      } else if (manualMode) {
        recipientValue = manualValue;
      } else {
        recipientValue =
          selectedAccount?.nickname ||
          selectedAccount?.upiId ||
          selectedAccount?.walletAddress ||
          selectedAccount?.address ||
          "";
      }

      navigate("/exchange/manual", {
        state: {
          proof: {
            exchangeId,
            transactionId: exchangeId,
            summary: previewData.summary,
            direction: previewData.direction,

            // ✅ CRITICAL FIX
            sendingDetails: previewData.sendingDetails,

            // ✅ CORRECT METHOD + ADDRESS
            transferLabel:
              previewData.sendingDetails?.find(
                (x) => x.label === "Method"
              )?.value || "Transfer",

            transferValue:
              previewData.sendingDetails?.find(
                (x) => x.label === "Address"
              )?.value || "",

            // ✅ FIXED recipient value
            recipientLabel:
              previewData.receivingDetails?.[0]?.label || "Recipient",

            recipientValue,
          },
        },
      });

    } catch (err) {
      console.error(err);
      alert("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  /* button disabled logic */
  const isSubmitDisabled = () => {
    if (saving) return true;

    if (manualMode && requiredType === "bank") {
      return (
        !manualData.name.trim() ||
        !manualData.account.trim() ||
        !manualData.confirmAccount.trim() ||
        !manualData.ifsc.trim() ||
        manualData.account !== manualData.confirmAccount
      );
    }

    if (manualMode) return !manualValue.trim();

    return !selectedAccount;
  };

  if (!previewData) return null;

  return (
    <section className="exchange-preview">
      <div className="container">

        <div className="exchange-preview__toolbar">
          <Link to="/" className="exchange-preview__back-link">← Back</Link>
          <p className="exchange-preview__rate">{previewData.rateText}</p>
        </div>

        <div className="exchange-preview__card">

          <header className="exchange-preview__header">
            <p className="exchange-preview__id">
              Exchange ID: <span>#{previewData.exchangeId}</span>
            </p>
            <p className="exchange-preview__summary">
              {previewData.summary}
            </p>
          </header>

          <div className="exchange-preview__details-grid">
            <DetailSection
              title="Sending Details"
              rows={previewData.sendingDetails}
              variant="send"
            />
            <DetailSection
              title="Receiving Details"
              rows={previewData.receivingDetails}
              variant="recv"
            />
          </div>

          <form onSubmit={handleConfirm} className="exchange-preview__form">

            <label className="exchange-preview__form-label">
              Select {requiredType} account <span>*</span>
            </label>

            <div className="account-list">
              {filteredAccounts.map((acc) => (
                <AccountCard
                  key={acc.id}
                  acc={acc}
                  isActive={!manualMode && selectedAccount?.id === acc.id}
                  onSelect={(acc) => {
                    setSelectedAccount(acc);
                    setManualMode(false);
                  }}
                />
              ))}

              <div
                className={`account-card account-card--manual ${manualMode ? "active" : ""}`}
                onClick={() => {
                  setManualMode(true);
                  setSelectedAccount(null);
                }}
              >
                ✏️ Enter manually
              </div>
            </div>

            {/* Manual entry: bank gets 4 fields, others get single input */}
            {manualMode && requiredType === "bank" && (
              <>
                <input
                  type="text"
                  placeholder="Account Holder Name"
                  className="exchange-preview__input"
                  value={manualData.name}
                  onChange={(e) =>
                    handleManualDataChange("name", e.target.value)
                  }
                />
                <input
                  type="text"
                  placeholder="Account Number"
                  className="exchange-preview__input"
                  value={manualData.account}
                  onChange={(e) =>
                    handleManualDataChange("account", e.target.value)
                  }
                />
                <input
                  type="text"
                  placeholder="Re-enter Account Number"
                  className="exchange-preview__input"
                  value={manualData.confirmAccount}
                  onChange={(e) =>
                    handleManualDataChange("confirmAccount", e.target.value)
                  }
                />
                {manualData.confirmAccount &&
                  manualData.account !== manualData.confirmAccount && (
                    <p style={{ color: "red", fontSize: "0.85rem", marginTop: "-8px" }}>
                      Account numbers do not match.
                    </p>
                  )}
                <input
                  type="text"
                  placeholder="IFSC Code"
                  className="exchange-preview__input"
                  value={manualData.ifsc}
                  onChange={(e) =>
                    handleManualDataChange("ifsc", e.target.value)
                  }
                />
              </>
            )}

            {manualMode && requiredType !== "bank" && (
              <input
                type="text"
                placeholder={`Enter ${requiredType} details`}
                className="exchange-preview__input"
                value={manualValue}
                onChange={(e) => setManualValue(e.target.value)}
              />
            )}

            <button
              type="submit"
              disabled={isSubmitDisabled()}
              className="exchange-preview__action"
            >
              {saving ? "Saving..." : "Confirm Exchange"}
            </button>

          </form>
        </div>

        

      </div>
    </section>
  );
}