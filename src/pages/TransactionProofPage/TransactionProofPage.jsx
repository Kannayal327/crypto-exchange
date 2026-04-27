import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { db } from "../../firebase/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import "./TransactionProofPage.css";

const fallbackProof = {
  exchangeId: "#DEMO8632",
  transactionId: "demo123",
  direction: "crypto-to-fiat",
  title: "Complete Payment",
  summary: "Send 100 USDT via USDT (BEP20) and receive ₹8,600 INR.",
  transferLabel: "USDT / Crypto Wallet Address",
  transferValue: "0x2F433d2A581B9453CcFDF38B07C09363Ee48460",
  recipientLabel: "Your Bank Account",
  recipientValue: "830110110007998",
};

export default function TransactionProofPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const proofData = location.state?.proof ?? fallbackProof;
  const exchangeId =
    proofData.exchangeId?.replace?.("#", "") ||
    proofData.exchangeId;

  const [paymentRef, setPaymentRef] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const [recipientData, setRecipientData] = useState(null);
  const [loadingRecipient, setLoadingRecipient] = useState(false);

  const [adminDetails, setAdminDetails] = useState(null);

  const isCryptoToFiat =
    proofData.direction === "crypto-to-fiat";

  const refLabel = isCryptoToFiat
    ? "Transaction ID (TxID)"
    : "UTR / Bank Reference Number";

  const refPlaceholder = isCryptoToFiat
    ? "Paste blockchain transaction hash"
    : "Enter UTR / Reference Number";

  // Fetch recipient (user account)
  useEffect(() => {
    async function fetchRecipient() {
      try {
        setLoadingRecipient(true);

        const docSnap = await getDoc(
          doc(db, "transactions", exchangeId)
        );

        if (docSnap.exists()) {
          const data = docSnap.data();
          setRecipientData(data.recipient);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingRecipient(false);
      }
    }

    fetchRecipient();
  }, [exchangeId]);

  // Fetch admin wallet / bank details
  useEffect(() => {
    async function fetchAdmin() {
      try {
        const snap = await getDoc(
          doc(db, "adminSettings", "paymentDetails")
        );

        if (snap.exists()) {
          setAdminDetails(snap.data());
        }
      } catch (err) {
        console.error("Admin fetch error:", err);
      }
    }

    fetchAdmin();
  }, []);

  // ✅ FIXED: handles all recipient shapes
  const getRecipientDisplay = () => {
    if (!recipientData) return "Loading...";

    // 1️⃣ Saved account with nickname (existing flow)
    if (recipientData.nickname) {
      if (recipientData.type === "bank") {
        return `${recipientData.nickname} - ${recipientData.accountNumber}`;
      }
      if (recipientData.type === "upi") {
        return `${recipientData.nickname} - ${recipientData.upiId}`;
      }
      return `${recipientData.nickname} - ${recipientData.walletAddress}`;
    }

    // 2️⃣ Manual bank entry: { type: "bank", name, account, ifsc }
    if (recipientData.type === "bank" && recipientData.account) {
      return `${recipientData.name} - ${recipientData.account} (IFSC: ${recipientData.ifsc})`;
    }

    // 3️⃣ Manual UPI / crypto entry: { type, value }
    if (recipientData.value) {
      return recipientData.value;
    }

    return "No recipient data";
  };

  // Derive recipient type label
  const getRecipientTypeLabel = () => {
    if (!recipientData) return "Account";
    if (recipientData.type === "bank") return "Bank Account";
    if (recipientData.type === "upi") return "UPI ID";
    return "Crypto Wallet";
  };

  const getSendDetails = () => {
    if (!adminDetails) {
      return {
        label: proofData.transferLabel,
        value: proofData.transferValue,
      };
    }

    const method =
      proofData.sendingDetails
        ?.find((x) => x.label === "Method")
        ?.value?.toLowerCase() || "";

    if (method.includes("usdt")) {
      let network = "TRC20";
      if (method.includes("bep20")) network = "BEP20";
      if (method.includes("erc20")) network = "ERC20";

      return {
        label: `USDT (${network})`,
        value:
          adminDetails?.crypto?.usdt?.[network] ||
          proofData.transferValue ||
          "Wallet not available",
      };
    }

    if (method.includes("bank")) {
      return {
        label: "Bank Transfer",
        value: adminDetails?.bank
          ? `${adminDetails.bank.name} • ${adminDetails.bank.accountNumber}`
          : proofData.transferValue || "Bank details not available",
      };
    }

    if (method.includes("upi")) {
      return {
        label: "UPI ID",
        value:
          adminDetails?.upi?.upiId ||
          proofData.transferValue ||
          "UPI not available",
      };
    }

    return {
      label: proofData.transferLabel,
      value: proofData.transferValue,
    };
  };

  async function copyDetails() {
    try {
      const send = getSendDetails();
      await navigator.clipboard.writeText(send.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error(error);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!paymentRef.trim()) return;

    try {
      setLoading(true);

      const transactionId =
        proofData.transactionId ?? exchangeId;

      await updateDoc(
        doc(db, "transactions", transactionId),
        {
          paymentReference: paymentRef,
          referenceType: isCryptoToFiat ? "TXID" : "UTR",
          status: "verification-pending",
          submittedAt: new Date(),
        }
      );

      navigate(`/exchange/details/${transactionId}`);
    } catch (error) {
      console.error(error);
      alert("Failed to submit reference");
    } finally {
      setLoading(false);
    }
  }

  const sendDetails = getSendDetails();

  return (
    <section className="transaction-proof">
      <div className="transaction-proof__hero">
        <div className="container">
          <div className="transaction-proof__hero-bar">
            <Link
              to="/exchange/preview"
              className="transaction-proof__back-link"
            >
              ← Back to Preview
            </Link>
            <h1>{proofData.title}</h1>
          </div>
        </div>
      </div>

      <div className="container transaction-proof__container">
        <div className="transaction-proof__card">

          {/* SUMMARY */}
          <div className="transaction-proof__summary">
            <p className="transaction-proof__exchange-id">
              Exchange ID: {proofData.exchangeId}
            </p>
            <p className="transaction-proof__summary-text">
              {proofData.summary}
            </p>
          </div>

          {/* SEND BOX */}
          <div className="transaction-proof__instructions">
            <p className="transaction-proof__instruction-copy">
              SEND PAYMENT TO
            </p>
            <p className="transaction-proof__instruction-label">
              {sendDetails.label}
            </p>
            <p className="transaction-proof__instruction-value">
              {sendDetails.value}
            </p>

            <button
              type="button"
              onClick={copyDetails}
              className="transaction-proof__action"
            >
              {copied ? "Copied ✅" : "Copy Details"}
            </button>
          </div>

          {/* RECEIVE BOX */}
          <div className="transaction-proof__recipient">
            <span className="transaction-proof__recipient-label">
              YOU WILL RECEIVE HERE
            </span>

            <span className="transaction-proof__recipient-label">
              {loadingRecipient ? "..." : getRecipientTypeLabel()}
            </span>

            <strong className="transaction-proof__recipient-value">
              {loadingRecipient
                ? "Loading..."
                : getRecipientDisplay()}
            </strong>
          </div>

          {/* FORM */}
          <form
            className="transaction-proof__form"
            onSubmit={handleSubmit}
          >
            <label htmlFor="payment-ref">
              {refLabel} <span>*</span>
            </label>

            <textarea
              id="payment-ref"
              rows="3"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder={refPlaceholder}
              className="transaction-proof__file-input"
            />

            <p className="transaction-proof__hint">
              Submit valid payment reference for faster verification.
            </p>

            <button
              type="submit"
              className="transaction-proof__action"
              disabled={!paymentRef.trim() || loading}
            >
              {loading ? "Submitting..." : "Submit for Verification"}
            </button>
          </form>

        </div>
      </div>
    </section>
  );
}