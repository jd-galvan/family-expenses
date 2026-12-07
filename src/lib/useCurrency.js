"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_CURRENCY, SETUP_CURRENCIES } from "@/lib/currencies";

const CURRENCIES = [
  ...SETUP_CURRENCIES,
  { code: "CLP", symbol: "$", locale: "es-CL", label: "Peso chileno" },
];

function readLegacyCurrency() {
  const code = window.localStorage.getItem("currency");
  return CURRENCIES.some((currency) => currency.code === code) ? code : DEFAULT_CURRENCY;
}

function subscribeToStorage(callback) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function useCurrency(defaultCurrency) {
  const code = useSyncExternalStore(
    subscribeToStorage,
    () => defaultCurrency ?? readLegacyCurrency(),
    () => defaultCurrency ?? DEFAULT_CURRENCY
  );
  const currency = CURRENCIES.find((entry) => entry.code === code);

  const fmt = useCallback(
    (amount) =>
      Number(amount).toLocaleString(currency.locale, {
        style: "currency",
        currency: currency.code,
        minimumFractionDigits: currency.code === "CLP" ? 0 : 2,
        maximumFractionDigits: currency.code === "CLP" ? 0 : 2,
      }),
    [currency]
  );

  return { currency, fmt };
}
