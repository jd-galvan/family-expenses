"use client";

import Image from "next/image";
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
  const passwordInputType = showPassword ? "text" : "password";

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
      <main className={styles.loginCard}>
        <div className={styles.header}>
          <Image className={styles.logoIcon} src="/icon.svg" width={48} height={48} alt="" loading="eager" />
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
            <div className={styles.passwordField}>
              <input
                type={passwordInputType}
                id="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={styles.input}
                autoComplete={isSetup ? "new-password" : "current-password"}
                autoCapitalize="none"
                spellCheck={false}
                minLength={isSetup ? MIN_PASSWORD_LENGTH : undefined}
                maxLength={MAX_PASSWORD_LENGTH}
                aria-describedby={isSetup ? "password-hint" : undefined}
                required
              />
              <button
                type="button"
                className={styles.passwordToggle}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-controls={isSetup ? "password confirmation" : "password"}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {showPassword ? (
                    <>
                      <path d="M10.7 5.2A10.7 10.7 0 0 1 12 5c5.5 0 9.5 5.3 10 7a13.2 13.2 0 0 1-3 3.8M6.3 6.3C4 8 2.4 10.6 2 12c.5 1.7 4.5 7 10 7a10.7 10.7 0 0 0 5.7-1.7" />
                      <path d="M3 3l18 18M10 10a2.8 2.8 0 0 0 4 4" />
                    </>
                  ) : (
                    <>
                      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
            {isSetup && (
              <>
                <p id="password-hint" className={styles.subtitle}>Usa al menos {MIN_PASSWORD_LENGTH} caracteres.</p>
                <button type="button" className={styles.textButton} onClick={generatePassword} disabled={loading}>
                  Generar contraseña
                </button>
              </>
            )}
          </div>

          {isSetup && (
            <div className={styles.fieldGroup}>
              <label htmlFor="confirmation" className={styles.label}>Confirmar contraseña</label>
              <input
                type={passwordInputType}
                id="confirmation"
                name="confirmation"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                className={styles.input}
                autoComplete="new-password"
                autoCapitalize="none"
                spellCheck={false}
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
      </main>
    </div>
  );
}
