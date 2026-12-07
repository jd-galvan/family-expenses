"use client";

import { useState } from "react";
import { SETUP_CURRENCIES } from "@/lib/currencies";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/passwordPolicy";
import styles from "./page.module.css";

export default function LoginForm({ needsSetup, ownerName }) {
  const [isSetup, setIsSetup] = useState(needsSetup);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function generatePassword() {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const generated = btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_");
    setPassword(generated);
    setConfirmation(generated);
    setShowPassword(true);
    setError("");
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSetup && password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: isSetup ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isSetup ? { password, defaultCurrency } : { password }),
      });

      if (res.ok) {
        window.location.replace("/dashboard");
        return;
      }

      if (res.status === 409) {
        setIsSetup(!isSetup);
        setPassword("");
        setConfirmation("");
        setShowPassword(false);
      }

      const data = await res.json().catch(() => null);
      setError(data?.error ?? "No se pudo completar la solicitud. Inténtalo de nuevo.");
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.loginCard}>
        <div className={styles.header}>
          <div className={styles.logoIcon}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <h1 className={styles.title}>Family Expenses</h1>
          <p className={styles.subtitle}>
            {ownerName ? `Gestión de finanzas familiares de ${ownerName}` : "Gestión de finanzas familiares"}
          </p>
        </div>

        <form method="post" onSubmit={handleSubmit} className={styles.form}>
          {isSetup && (
            <p className={styles.subtitle}>Crea una contraseña para proteger tus finanzas familiares.</p>
          )}
          <div className={styles.fieldGroup}>
            <label htmlFor="password" className={styles.label}>
              Contraseña
            </label>
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
              autoComplete={isSetup ? "new-password" : "current-password"}
              minLength={isSetup ? MIN_PASSWORD_LENGTH : undefined}
              maxLength={MAX_PASSWORD_LENGTH}
              aria-describedby={isSetup ? "password-hint" : undefined}
              required
              autoFocus
            />
            {isSetup && (
              <>
                <p id="password-hint" className={styles.subtitle}>Usa al menos {MIN_PASSWORD_LENGTH} caracteres.</p>
                <div className={styles.passwordActions}>
                  <button type="button" className={styles.textButton} onClick={generatePassword} disabled={loading}>
                    Generar contraseña
                  </button>
                  <button
                    type="button"
                    className={styles.textButton}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Ocultar" : "Mostrar"}
                  </button>
                </div>
              </>
            )}
          </div>

          {isSetup && (
            <div className={styles.fieldGroup}>
              <label htmlFor="confirmation" className={styles.label}>Confirmar contraseña</label>
              <input
                type="password"
                id="confirmation"
                name="confirmation"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                className={styles.input}
                autoComplete="new-password"
                maxLength={MAX_PASSWORD_LENGTH}
                required
              />
            </div>
          )}

          {isSetup && (
            <div className={styles.fieldGroup}>
              <label htmlFor="default-currency" className={styles.label}>Moneda por defecto</label>
              <select
                id="default-currency"
                name="defaultCurrency"
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value)}
                className={styles.input}
                required
              >
                <option value="" disabled>Elige una moneda</option>
                {SETUP_CURRENCIES.map(({ code, label }) => (
                  <option key={code} value={code}>{label} ({code})</option>
                ))}
              </select>
            </div>
          )}

          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className={styles.submitButton} disabled={loading}>
            {loading ? "Continuando…" : isSetup ? "Guardar contraseña" : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
