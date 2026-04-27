import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";
import {
  EXCHANGE_DIRECTION,
  INR_RESERVE_AMOUNT,
  MAX_CRYPTO_AMOUNT,
  MIN_CRYPTO_AMOUNT,
  formatAmount,
  formatLimit,
  generateExchangeId,
} from "../../data/exchangeConfig";

import {
  collection,
  query,
  where,
  getDocs,
  getDoc,
  doc,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";

const EXCHANGE_RATES = [
  { code: "T", tone: "green", currency: "Tether BEP20 - USDT", buyAt: "Rs96.00", sellAt: "Rs86.00" },
  { code: "U", tone: "orange", currency: "UPI (Bhim/Gpay/PhonePe etc.) - INR", buyAt: "Rs1.00", sellAt: "Rs1.00" },
];

const RESERVES = [
  { code: "T", tone: "green", currency: "Tether BEP20 - USDT", reserved: "5.01 USDT" },
  { code: "U", tone: "orange", currency: "UPI (Bhim/Gpay/PhonePe etc.) - INR", reserved: "82,007,813.80 INR" },
];

const REVIEW_POOL = [
  {
    name: "Amit Verma",
    role: "Freelancer",
    review: "The exchange flow feels fast and clear. I always know the amount, the rate, and the proof step.",
  },
  {
    name: "Riya Sharma",
    role: "Trader",
    review: "I like the simple tracking and the clean summary page. It feels much more trustworthy than cluttered apps.",
  },
  {
    name: "Sandeep Kumar",
    role: "Small Business Owner",
    review: "The INR to crypto and crypto to INR switch is easy to understand, even for non-technical users.",
  },
  {
    name: "Harsh Patel",
    role: "Consultant",
    review: "The layout is modern, responsive, and practical. The reserve and rates sections make the homepage useful.",
  },
  {
    name: "Sneha Joshi",
    role: "Remote Employee",
    review: "Uploading proof and checking details feels organized. The multi-step flow is much smoother now.",
  },
];

function pickRandomItems(items, count) {
  const pool = [...items];

  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }

  return pool.slice(0, count);
}

function AssetBadge({ code, tone }) {
  return <span className={`home-page__asset-badge home-page__asset-badge--${tone}`}>{code}</span>;
}

function buildTrackedDetails(exchangeId) {
  return {
    exchangeId,
    status: "Pending",
    submittedAt: new Date().toISOString(),
    proofFileName: "manual-review-pending",
    recipientLabel: "Tracked Exchange ID",
    recipientValue: exchangeId,
    sendingDetails: [
      { label: "Method", value: "Tether BEP20" },
      { label: "Currency", value: "USDT" },
      { label: "Amount", value: "100.00 USDT" },
      { label: "Charge", value: "0.00 USDT" },
      { label: "Total Sending Amount Including Charge", value: "100.00 USDT" },
    ],
    receivingDetails: [
      { label: "Method", value: "Bank Transfer" },
      { label: "Currency", value: "INR" },
      { label: "Amount", value: "8,600.00 INR" },
      { label: "Charge", value: "0.00 INR" },
      { label: "Receivable Amount After Charge", value: "8,600.00 INR" },
    ],
  };
}

export default function HomePage() {
  const navigate = useNavigate();
  const [direction, setDirection] = useState(EXCHANGE_DIRECTION.CRYPTO_TO_FIAT);

  // --- Dynamic options loaded from Firestore ---
  const [cryptoOptions, setCryptoOptions] = useState([]);
  const [fiatOptions, setFiatOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);

  const [sendCurrency, setSendCurrency] = useState("");
  const [receiveMethod, setReceiveMethod] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [trackExchangeId, setTrackExchangeId] = useState("");
  const [featuredReviews] = useState(() => pickRandomItems(REVIEW_POOL, 3));
  const [latestExchanges, setLatestExchanges] = useState([]);

  // Load exchange options from Firestore adminSettings/exchangeOptions
  useEffect(() => {
    async function loadOptions() {
      try {
        const snap = await getDoc(doc(db, "adminSettings", "exchangeOptions"));

        if (snap.exists()) {
          const data = snap.data();

          const enabledCrypto = (data.crypto ?? []).filter((opt) => opt.enabled !== false);
          const enabledFiat = (data.fiat ?? []).filter((opt) => opt.enabled !== false);

          setCryptoOptions(enabledCrypto);
          setFiatOptions(enabledFiat);

          // Set default selections from the loaded data
          if (enabledCrypto.length > 0) {
            setSendCurrency(enabledCrypto[0].value);
          }
          if (enabledFiat.length > 0) {
            setReceiveMethod(enabledFiat[0].value);
          }
        }
      } catch (error) {
        console.error("Failed to load exchange options:", error);
      } finally {
        setOptionsLoading(false);
      }
    }

    loadOptions();
  }, []);

  // Load latest completed exchanges from Firestore
useEffect(() => {
  async function loadLatest() {
    try {
      // ✅ REMOVE status filter → get all transactions
      const snap = await getDocs(collection(db, "transactions"));

      const rows = snap.docs.map((docSnap) => {
        const item = docSnap.data();

        const dt = item.createdAt?.seconds
          ? new Date(item.createdAt.seconds * 1000)
          : new Date(item.createdAt || Date.now());

        const isCF = item.direction === "crypto-to-fiat";

        // ✅ extract from Firestore structure
        const sendMethod = item.sendingDetails?.find(
          (x) => x.label === "Method"
        )?.value;

        const receiveMethod = item.receivingDetails?.find(
          (x) => x.label === "Method"
        )?.value;

        const sendAmount = item.sendingDetails?.find(
          (x) => x.label === "Amount"
        )?.value;

        const receiveAmount = item.receivingDetails?.find(
          (x) => x.label === "Amount"
        )?.value;

        return {
          // ✅ no "Verified User"
          user: item.email
            ? item.email.split("@")[0].slice(0, 5) + "****"
            : "User",

          sentCode: isCF ? "T" : "U",
          sentTone: isCF ? "green" : "orange",
          sentLabel: sendMethod || "-",

          receivedCode: isCF ? "U" : "T",
          receivedTone: isCF ? "orange" : "green",
          receivedLabel: receiveMethod || "-",

          amountPrimary: `${sendAmount || "-"} → ${receiveAmount || "-"}`,
          amountSecondary: dt.toLocaleDateString("en-IN"),
          datePrimary: dt.toLocaleString("en-IN"),
          time: dt.getTime(),
        };
      });

      // ✅ latest first
      rows.sort((a, b) => b.time - a.time);

      // ✅ show exactly 5
      setLatestExchanges(rows.slice(0, 5));

    } catch (error) {
      console.error("Failed to load latest exchanges:", error);
    }
  }

  loadLatest();
}, []);

  // Safe lookups with optional chaining and fallback objects
  const selectedSendCurrency =
    cryptoOptions.find((option) => option.value === sendCurrency) ??
    cryptoOptions[0] ??
    null;

  const selectedReceiveMethod =
    fiatOptions.find((option) => option.value === receiveMethod) ??
    fiatOptions[0] ??
    null;

  const isCryptoToFiat = direction === EXCHANGE_DIRECTION.CRYPTO_TO_FIAT;
  const activeCryptoOption = selectedSendCurrency;

  // Guard: if options aren't loaded yet, rate and badge will be null/undefined
  const activeRate = activeCryptoOption?.rate ?? null;

  const numericAmount = sendAmount === "" ? NaN : Number(sendAmount);
  const hasAmount = sendAmount !== "";
  const isNumericAmount = Number.isFinite(numericAmount);
  const isSupportedPair = activeRate !== null && activeRate !== undefined;
  const minSendAmount = isSupportedPair
    ? isCryptoToFiat
      ? MIN_CRYPTO_AMOUNT
      : MIN_CRYPTO_AMOUNT * activeRate
    : null;
  const maxSendAmount = isSupportedPair
    ? isCryptoToFiat
      ? MAX_CRYPTO_AMOUNT
      : MAX_CRYPTO_AMOUNT * activeRate
    : null;
  const isBelowMinimum = isNumericAmount && isSupportedPair && numericAmount < minSendAmount;
  const isAboveMaximum = isNumericAmount && isSupportedPair && numericAmount > maxSendAmount;
  const hasValidAmount = isNumericAmount && !isBelowMinimum && !isAboveMaximum;
  const hasAmountFieldError = hasAmount && (!isNumericAmount || isBelowMinimum || isAboveMaximum);
  const calculatedAmount =
    isNumericAmount && isSupportedPair
      ? isCryptoToFiat
        ? numericAmount * activeRate
        : numericAmount / activeRate
      : NaN;

  // Safe badge reads with fallback
  const sendBadge = isCryptoToFiat
    ? (activeCryptoOption?.badge ?? "")
    : (selectedReceiveMethod?.badge ?? "");
  const getBadge = isCryptoToFiat
    ? (selectedReceiveMethod?.badge ?? "")
    : (activeCryptoOption?.badge ?? "");

  const sendLimitText = isSupportedPair
    ? `Limit: ${formatLimit(minSendAmount)} - ${formatLimit(maxSendAmount)} ${sendBadge}`
    : activeCryptoOption
    ? `Live rate for ${activeCryptoOption.badge ?? activeCryptoOption.label} is not configured yet.`
    : "Loading options...";

  const receiveLimitText = isSupportedPair
    ? isCryptoToFiat
      ? `Limit: ${formatLimit(MIN_CRYPTO_AMOUNT * activeRate)} - ${formatLimit(MAX_CRYPTO_AMOUNT * activeRate)} INR`
      : `Limit: ${formatLimit(MIN_CRYPTO_AMOUNT)} - ${formatLimit(MAX_CRYPTO_AMOUNT)} ${activeCryptoOption?.badge ?? ""}`
    : "Auto calculation is available for USDT (BEP20) right now.";

  const reserveText = isSupportedPair
    ? isCryptoToFiat
      ? `Reserve: ${formatLimit(INR_RESERVE_AMOUNT)} INR`
      : `Reserve: ${formatAmount(INR_RESERVE_AMOUNT / activeRate)} ${activeCryptoOption?.badge ?? ""}`
    : "Reserve updates when a live rate is available.";

  let errorMessage = "";

  if (optionsLoading) {
    errorMessage = "Loading exchange options...";
  } else if (cryptoOptions.length === 0 || fiatOptions.length === 0) {
    errorMessage = "Exchange options are unavailable. Please try again later.";
  } else if (hasAmount && !isNumericAmount) {
    errorMessage = "Enter a valid amount to continue.";
  } else if (isBelowMinimum) {
    errorMessage = `Minimum exchange amount is ${formatLimit(minSendAmount)} ${sendBadge}.`;
  } else if (isAboveMaximum) {
    errorMessage = `Maximum exchange amount is ${formatLimit(maxSendAmount)} ${sendBadge}.`;
  } else if (!isSupportedPair) {
    errorMessage = `${activeCryptoOption?.label ?? "Selected crypto"} pricing is not configured yet. USDT (BEP20) is available in this demo.`;
  }

  const getAmount = Number.isFinite(calculatedAmount) ? formatAmount(calculatedAmount) : "";
  const isActionDisabled =
    optionsLoading ||
    cryptoOptions.length === 0 ||
    fiatOptions.length === 0 ||
    !hasValidAmount ||
    !isSupportedPair ||
    Boolean(errorMessage);

  function handleSwapDirection() {
    if (isNumericAmount && isSupportedPair) {
      const swappedAmount = isCryptoToFiat
        ? numericAmount * activeRate
        : numericAmount / activeRate;
      setSendAmount(swappedAmount.toFixed(2).replace(/\.00$/, ""));
    }

    setDirection((currentDirection) =>
      currentDirection === EXCHANGE_DIRECTION.CRYPTO_TO_FIAT
        ? EXCHANGE_DIRECTION.FIAT_TO_CRYPTO
        : EXCHANGE_DIRECTION.CRYPTO_TO_FIAT
    );
  }

  function handleExchangePreview() {
    if (isActionDisabled) {
      return;
    }

    const sendingOption = isCryptoToFiat ? activeCryptoOption : selectedReceiveMethod;
    const receivingOption = isCryptoToFiat ? selectedReceiveMethod : activeCryptoOption;
    const formattedSendAmount = `${formatAmount(numericAmount)} ${sendBadge}`;
    const formattedGetAmount = `${getAmount} ${getBadge}`;

    navigate("/exchange/preview", {
      state: {
        exchange: {
          exchangeId: generateExchangeId(),
          direction,
          summary: `Send ${formattedSendAmount} via ${sendingOption?.label ?? ""} to get ${formattedGetAmount} via ${receivingOption?.label ?? ""}.`,
          sendingDetails: [
            { label: "Method", value: sendingOption?.label ?? "" },
            { label: "Currency", value: sendBadge },
            { label: "Amount", value: formattedSendAmount },
            { label: "Charge", value: `0.00 ${sendBadge}` },
            { label: "Total Sending Amount Including Charge", value: formattedSendAmount },
          ],
          receivingDetails: [
            { label: "Method", value: receivingOption?.label ?? "" },
            { label: "Currency", value: getBadge },
            { label: "Amount", value: formattedGetAmount },
            { label: "Charge", value: `0.00 ${getBadge}` },
            { label: "Receivable Amount After Charge", value: formattedGetAmount },
          ],
          recipientLabel: isCryptoToFiat
            ? `Your ${receivingOption?.label ?? ""} Wallet Number / ID`
            : `Your ${receivingOption?.label ?? ""} Wallet Address`,
          recipientPlaceholder: isCryptoToFiat
            ? `Enter your ${receivingOption?.label ?? ""} Wallet Number / ID`
            : `Enter your ${receivingOption?.label ?? ""} Wallet Address`,
        },
      },
    });
  }

  function handleTrackExchange() {
    const normalizedExchangeId = trackExchangeId.trim().replace(/^#/, "");

    if (!normalizedExchangeId) {
      return;
    }

    navigate(`/exchange/details/${normalizedExchangeId}`, {
      state: {
        details: buildTrackedDetails(normalizedExchangeId),
      },
    });
  }

  return (
    <section className="home-page">

      {/* HERO SECTION */}
      <div className="container home-page__layout">

        {/* LEFT SIDE */}
        <div className="home-page__primary-column">

          <section className="surface-card home-page__exchange-card">
            <div className="home-page__card-glow" aria-hidden="true" />

            <div className="home-page__panels">

              {/* YOU SEND */}
              <section className="home-page__panel">
                <header className="home-page__panel-header">
                  <p className="home-page__panel-label">You Send</p>
                  <p className="home-page__panel-subtitle">
                    {isCryptoToFiat
                      ? "Select your crypto and enter the transfer amount."
                      : "Select your INR method and enter the amount you want to send."}
                  </p>
                </header>

                <div className="home-page__field">
                  <label htmlFor="send-currency">You Send</label>

                  <div className="home-page__select-wrap">
                    <select
                      id="send-currency"
                      value={isCryptoToFiat ? sendCurrency : receiveMethod}
                      onChange={(event) =>
                        isCryptoToFiat
                          ? setSendCurrency(event.target.value)
                          : setReceiveMethod(event.target.value)
                      }
                      className="home-page__select"
                      disabled={optionsLoading}
                    >
                      {optionsLoading ? (
                        <option value="">Loading...</option>
                      ) : (
                        (isCryptoToFiat ? cryptoOptions : fiatOptions).map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div className="home-page__field">
                  <label htmlFor="send-amount">Send Amount</label>

                  <div className="home-page__input-group">
                    <input
                      id="send-amount"
                      type="number"
                      min={minSendAmount ?? undefined}
                      max={maxSendAmount ?? undefined}
                      step="0.01"
                      placeholder="Enter amount"
                      value={sendAmount}
                      onChange={(event) => setSendAmount(event.target.value)}
                      className={`home-page__input ${
                        hasAmountFieldError ? "home-page__input--error" : ""
                      }`}
                      disabled={optionsLoading}
                    />

                    <div className="home-page__badge">{sendBadge}</div>
                  </div>

                  <p className="home-page__helper">{sendLimitText}</p>
                </div>
              </section>

              {/* SWAP */}
              <button
                type="button"
                className="home-page__swap"
                onClick={handleSwapDirection}
                disabled={optionsLoading}
              >
                ⇄
              </button>

              {/* YOU GET */}
              <section className="home-page__panel">
                <header className="home-page__panel-header">
                  <p className="home-page__panel-label">You Get</p>

                  <p className="home-page__panel-subtitle">
                    {isCryptoToFiat
                      ? "Choose how you want to receive your INR payout."
                      : "Choose which crypto asset you want to receive."}
                  </p>
                </header>

                <div className="home-page__field">
                  <label htmlFor="receive-method">You Get</label>

                  <div className="home-page__select-wrap">
                    <select
                      id="receive-method"
                      value={isCryptoToFiat ? receiveMethod : sendCurrency}
                      onChange={(event) =>
                        isCryptoToFiat
                          ? setReceiveMethod(event.target.value)
                          : setSendCurrency(event.target.value)
                      }
                      className="home-page__select"
                      disabled={optionsLoading}
                    >
                      {optionsLoading ? (
                        <option value="">Loading...</option>
                      ) : (
                        (isCryptoToFiat ? fiatOptions : cryptoOptions).map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div className="home-page__field">
                  <label htmlFor="get-amount">Get Amount</label>

                  <div className="home-page__input-group">
                    <input
                      id="get-amount"
                      type="text"
                      value={getAmount}
                      readOnly
                      placeholder="Auto calculated"
                      className="home-page__input home-page__input--readonly"
                    />

                    <span className="home-page__badge">{getBadge}</span>
                  </div>

                  <div className="home-page__meta">
                    <p className="home-page__helper">{receiveLimitText}</p>
                    <p className="home-page__helper">{reserveText}</p>
                  </div>
                </div>
              </section>
            </div>

            <div className="home-page__footer">
              <div className="home-page__status">
                {errorMessage ? (
                  <p className="home-page__error">{errorMessage}</p>
                ) : (
                  <p className="home-page__hint">
                    Amounts update instantly while you type.
                  </p>
                )}
              </div>

              <button
                type="button"
                className="home-page__action"
                disabled={isActionDisabled}
                onClick={handleExchangePreview}
              >
                Exchange Now
              </button>
            </div>
          </section>

        </div>

        {/* RIGHT SIDE TRACK */}
        <aside className="home-page__sidebar">

          <section className="surface-card home-page__sidebar-card">
            <div className="home-page__section-header home-page__section-header--compact">
              <h2>Track Your Exchange</h2>
            </div>

            <input
              type="text"
              value={trackExchangeId}
              onChange={(event) => setTrackExchangeId(event.target.value)}
              placeholder="Your exchange ID"
              className="home-page__track-input"
            />

            <button
              type="button"
              className="home-page__sidebar-action"
              onClick={handleTrackExchange}
              disabled={!trackExchangeId.trim()}
            >
              Track Now
            </button>
          </section>

        </aside>

      </div>

      {/* FULL WIDTH LATEST EXCHANGES */}
      <div className="container home-page__latest-section">

        <section className="surface-card home-page__table-card">
          <div className="home-page__section-header">
            <h2>Latest Exchanges</h2>
            <p>Recent transactions from the live exchange flow.</p>
          </div>

          <div className="home-page__table-wrap">
            {latestExchanges.length === 0 ? (
              <p className="home-page__empty-state">
                No completed exchanges to display yet.
              </p>
            ) : (
              <table className="home-page__table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Sent</th>
                    <th>Received</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {latestExchanges.map((exchange) => (
                    <tr key={`${exchange.user}-${exchange.datePrimary}`}>
                      <td className="home-page__user-cell">{exchange.user}</td>

                      <td>
                        <div className="home-page__asset-row">
                          <AssetBadge
                            code={exchange.sentCode}
                            tone={exchange.sentTone}
                          />
                          <span>{exchange.sentLabel}</span>
                        </div>
                      </td>

                      <td>
                        <div className="home-page__asset-row">
                          <AssetBadge
                            code={exchange.receivedCode}
                            tone={exchange.receivedTone}
                          />
                          <span>{exchange.receivedLabel}</span>
                        </div>
                      </td>

                      <td>
                        <p className="home-page__table-primary">
                          {exchange.amountPrimary}
                        </p>
                        <p className="home-page__table-secondary">
                          {exchange.amountSecondary}
                        </p>
                      </td>

                      <td>
                        <p className="home-page__table-primary">
                          {exchange.datePrimary}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

      </div>

      {/* REVIEWS */}
      <div className="container home-page__reviews-section">

        <div className="home-page__section-header">
          <h2>What Users Are Saying</h2>
          <p>Three reviews are featured randomly when the page loads.</p>
        </div>

        <div className="home-page__reviews-grid">
          {featuredReviews.map((review) => (
            <article
              key={review.name}
              className="surface-card home-page__review-card"
            >
              <p className="home-page__review-stars">★★★★★</p>

              <p className="home-page__review-copy">{review.review}</p>

              <div className="home-page__review-author">
                <strong>{review.name}</strong>
                <span>{review.role}</span>
              </div>
            </article>
          ))}
        </div>

      </div>

    </section>
  );
}