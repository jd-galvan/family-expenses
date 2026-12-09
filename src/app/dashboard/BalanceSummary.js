import styles from "./balance-summary.module.css";

function signedCurrency(cents, fmt) {
  if (cents === null) return "—";
  if (cents === 0) return fmt(0);
  return cents > 0 ? `+${fmt(cents / 100)}` : fmt(cents / 100);
}

function BalanceWaterfall({ opening, afterIncome, balance }) {
  const minimum = Math.min(0, opening, afterIncome, balance);
  const maximum = Math.max(0, opening, afterIncome, balance);
  const position = (value) => maximum === minimum
    ? 50
    : 7 + ((maximum - value) / (maximum - minimum)) * 86;

  const steps = [
    { name: "opening", from: 0, to: opening },
    { name: "income", from: opening, to: afterIncome },
    { name: "expenses", from: afterIncome, to: balance },
    { name: "closing", from: 0, to: balance },
  ];

  return (
    <div className={styles.plot} aria-hidden="true" style={{ "--zero": `${position(0)}%` }}>
      <div className={styles.zeroLine}><span>0</span></div>
      {steps.map(({ name, from, to }) => (
        <div
          key={name}
          className={styles.step}
          data-step={name}
          data-negative={to < 0}
          style={{
            "--bar-top": `${position(Math.max(from, to))}%`,
            "--bar-height": `${Math.abs(position(to) - position(from))}%`,
            "--connector-top": `${position(to)}%`,
          }}
        >
          <div className={styles.bar} data-flat={from === to} />
        </div>
      ))}
    </div>
  );
}

export default function BalanceSummary({ opening, income, expenses, fmt, loading, error, beforeStart }) {
  // Compute the waterfall in cents so the zero line and displayed balance agree.
  const openingCents = opening === null ? null : Math.round(opening * 100);
  const incomeCents = income === null ? null : Math.round(income * 100);
  const expenseCents = expenses === null ? null : -Math.round(expenses * 100);
  const complete = openingCents !== null && incomeCents !== null && expenseCents !== null;
  const afterIncome = complete ? openingCents + incomeCents : null;
  const balance = complete ? afterIncome + expenseCents : null;
  const balanceAmount = balance === null ? "—" : fmt(balance / 100);

  const details = [
    { name: "opening", label: "Saldo inicial", amount: openingCents === null ? "—" : fmt(openingCents / 100) },
    { name: "income", label: "Ingresos", amount: signedCurrency(incomeCents, fmt) },
    { name: "expenses", label: "Egresos", amount: signedCurrency(expenseCents, fmt) },
  ];

  return (
    <section className={styles.summary} aria-label="Saldos del mes" aria-busy={loading}>
      {complete ? (
        <BalanceWaterfall opening={openingCents} afterIncome={afterIncome} balance={balance} />
      ) : (
        <div className={styles.plot} aria-hidden="true" />
      )}

      <dl className={styles.ledger} aria-live="polite">
        <div className={styles.closing} data-negative={balance < 0}>
          <dt>Balance</dt>
          <dd data-long-amount={balanceAmount.length > 15}>{balanceAmount}</dd>
        </div>
        {details.map(({ name, label, amount }) => (
          <div key={name} className={styles.detail} data-metric={name}>
            <dt>{label}</dt>
            <dd data-long-amount={amount.length > 15}>{amount}</dd>
          </div>
        ))}
      </dl>
      {error && <p className={styles.error} role="status">No se pudieron cargar todos los saldos de este mes.</p>}
      {!error && beforeStart && <p className={styles.notice}>Este mes es anterior al primer saldo inicial registrado.</p>}
    </section>
  );
}
