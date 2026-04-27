export const EXCHANGE_DIRECTION = {
  CRYPTO_TO_FIAT: "crypto-to-fiat",
  FIAT_TO_CRYPTO: "fiat-to-crypto",
};

export const CRYPTO_OPTIONS = [
  { value: "usdt-bep20", label: "USDT (BEP20)", badge: "USDT", rate: 86 },
  { value: "btc", label: "BTC", badge: "BTC", rate: null },
  { value: "eth", label: "ETH", badge: "ETH", rate: null },
];

export const FIAT_OPTIONS = [
  { value: "bank-transfer", label: "Bank Transfer (INR)", badge: "INR" },
  { value: "upi", label: "UPI", badge: "INR" },
];

export const USDT_RATE = 86;
export const MIN_CRYPTO_AMOUNT = 40;
export const MAX_CRYPTO_AMOUNT = 500;
export const INR_RESERVE_AMOUNT = 5732852;

export function formatAmount(value) {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatLimit(value) {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });
}

export function generateExchangeId() {
  return `#${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}
