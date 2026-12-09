"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
  ResponsiveContainer, PieChart, Pie,
} from "recharts";
import styles from "./dashboard.module.css";
import BalanceSummary from "./BalanceSummary";
import { fetchWithSession } from "@/lib/fetchWithSession";
import { useCurrency } from "@/lib/useCurrency";

const COLORS = [
  "#4a937e", "#6a82a9", "#c18165", "#947db3",
  "#b3667b", "#a88945", "#508c9b", "#799456",
];

const compactNumber = new Intl.NumberFormat("es-MX", { notation: "compact", maximumFractionDigits: 1 });

const TOOLTIP_STYLE = {
  background: "var(--chart-tooltip)",
  border: "1px solid var(--line)",
  borderRadius: "9px",
  color: "var(--foreground)",
  boxShadow: "var(--shadow)",
};

function getPrevMonths(month, count) {
  const [year, m] = month.split("-").map(Number);
  const months = [];
  for (let i = count; i >= 0; i--) {
    const d = new Date(year, m - 1 - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("es-MX", { month: "short" });
    months.push({ value, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return months;
}

function buildMonthOptions() {
  const startDate = new Date(2026, 3, 1); // Abril 2026
  const options = [];
  const current = new Date();
  current.setDate(1);
  while (current >= startDate) {
    const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}`;
    const label = current.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
    options.push({ value, label: label.charAt(0).toUpperCase() + label.slice(1) });
    current.setMonth(current.getMonth() - 1);
  }
  return options;
}

function sumTransactions(transactions, type) {
  return transactions.reduce((sum, t) => t.type === type ? sum + parseFloat(t.amount) : sum, 0);
}

async function loadTransactions(month) {
  const res = await fetchWithSession(`/api/transactions?month=${month}`);
  return res.ok ? res.json() : null;
}

async function loadOpeningBalance(month) {
  const res = await fetchWithSession("/api/balances", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ month }),
  });
  const result = await res.json();
  if (res.ok) return { value: Number(result.initialBalance) };
  if (result.code === "INITIAL_BALANCE_REQUIRED") return { needsInput: true };
  if (result.code === "BALANCE_BEFORE_START") return { beforeStart: true };
  return null;
}

export default function Dashboard({ defaultCurrency }) {
  const router = useRouter();
  const { fmt } = useCurrency(defaultCurrency);
  const monthOptions = buildMonthOptions();
  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0].value);
  const monthLabel = monthOptions.find((option) => option.value === selectedMonth)?.label;
  const [loadedMonth, setLoadedMonth] = useState(null);
  const [balanceInput, setBalanceInput] = useState("");
  const [savingBalance, setSavingBalance] = useState(false);
  const [balanceError, setBalanceError] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let current = true;

    async function loadMonth() {
      const months = getPrevMonths(selectedMonth, 2);
      const [results, opening] = await Promise.all([
        Promise.all(months.map(({ value }) => loadTransactions(value).catch(() => null))),
        loadOpeningBalance(selectedMonth).catch(() => null),
      ]);

      if (!current) return;
      setLoadedMonth({
        month: selectedMonth,
        transactions: results.at(-1),
        monthlyTotals: months.flatMap(({ label }, i) => results[i] === null ? [] : [{
          name: label,
          ingresos: sumTransactions(results[i], "income"),
          egresos: sumTransactions(results[i], "expense"),
        }]),
        opening,
      });
    }

    loadMonth();
    return () => { current = false; };
  }, [selectedMonth]);

  const monthData = loadedMonth?.month === selectedMonth ? loadedMonth : null;
  const showBalanceModal = monthData?.opening?.needsInput === true;

  async function handleSaveBalance(event) {
    event.preventDefault();
    const month = selectedMonth;
    setSavingBalance(true);
    setBalanceError(false);
    try {
      const res = await fetchWithSession("/api/balances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, initialBalance: balanceInput }),
      });
      const result = await res.json();
      const opening = res.ok
        ? { value: Number(result.initialBalance) }
        : result.code === "INITIAL_BALANCE_ALREADY_SET"
          ? await loadOpeningBalance(month)
          : null;

      if (!opening || opening.needsInput) {
        setBalanceError(true);
        return;
      }

      setLoadedMonth((data) => data?.month === month ? { ...data, opening } : data);
      setBalanceInput("");
    } catch {
      setBalanceError(true);
    } finally {
      setSavingBalance(false);
    }
  }

  async function handleLogout() {
    setLogoutError(false);
    setLoggingOut(true);
    try {
      const res = await fetch("/api/auth", { method: "DELETE" });
      if (res.ok) {
        window.location.replace("/");
        return;
      }
      setLogoutError(true);
    } catch {
      setLogoutError(true);
    } finally {
      setLoggingOut(false);
    }
  }

  const transactions = monthData?.transactions;
  const expenses = transactions?.filter((t) => t.type === "expense") ?? [];
  const totalIngresos = transactions ? sumTransactions(transactions, "income") : null;
  const totalGastos = transactions ? sumTransactions(transactions, "expense") : null;

  const expenseByCategory = Object.values(
    expenses.reduce((acc, t) => {
      const key = t.categoryName || "Sin categoría";
      if (!acc[key]) acc[key] = { name: key, value: 0 };
      acc[key].value += parseFloat(t.amount);
      return acc;
    }, {})
  );

  return (
    <>
      {showBalanceModal && (
        <dialog
          className={styles.modal}
          aria-labelledby="balance-title"
          aria-describedby="balance-description"
          onCancel={(event) => event.preventDefault()}
          ref={(dialog) => {
            if (dialog && !dialog.open) dialog.showModal();
          }}
        >
          <h2 id="balance-title" className={styles.modalTitle}>Saldo inicial</h2>
          <p id="balance-description" className={styles.modalDesc}>
            Indica cuánto dinero tenías al comenzar {monthLabel?.toLocaleLowerCase("es")}.
          </p>
          <form className={styles.modalForm} onSubmit={handleSaveBalance}>
            <input
              type="number"
              step="0.01"
              aria-label="Saldo inicial"
              placeholder="0.00"
              value={balanceInput}
              onChange={(e) => setBalanceInput(e.target.value)}
              className={styles.modalInput}
              required
              autoFocus
            />
            {balanceError && <p className={styles.modalError} role="alert">No se pudo guardar el saldo inicial. Inténtalo de nuevo.</p>}
            <button type="submit" disabled={savingBalance || balanceInput === ""} className={styles.modalButton}>
              {savingBalance ? "Guardando..." : "Guardar"}
            </button>
          </form>
        </dialog>
      )}

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.headerLeft}>
            <Image className={styles.logo} src="/icon.svg" width={40} height={40} alt="" loading="eager" />
            <span className={styles.appTitle}>Family Expenses</span>
          </div>
          <div className={styles.headerRight}>
            <button onClick={() => router.push("/transactions")} className={styles.registerButton}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Registrar
            </button>
            <button onClick={() => router.push("/categories")} className={styles.navButton}>
              Categorías
            </button>
            <button onClick={handleLogout} disabled={loggingOut} className={styles.logoutButton}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        {logoutError && <p role="alert" className={styles.error}>No se pudo cerrar la sesión. Inténtalo de nuevo.</p>}
        <section className={styles.welcomeSection}>
          <div>
            <h1 className={styles.welcomeTitle}>Resumen familiar</h1>
            <p className={styles.welcomeSubtitle}>Finanzas del mes seleccionado</p>
          </div>
          <select
            aria-label="Mes"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className={styles.monthSelector}
          >
            {monthOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </section>

        <BalanceSummary
          opening={monthData?.opening?.value ?? null}
          income={totalIngresos}
          expenses={totalGastos}
          fmt={fmt}
          loading={monthData === null}
          error={monthData !== null && (!monthData.opening || !transactions)}
          beforeStart={monthData?.opening?.beforeStart}
        />

        {loadedMonth && (
          <section className={styles.chartsGrid}>
            <div className={styles.chartCard}>
              <h2 className={styles.chartTitle}>Ingresos y egresos</h2>
              <p className={styles.chartPeriod}>Últimos 3 meses</p>
              <div className={styles.chartContainer}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthData?.monthlyTotals ?? []} barCategoryGap="28%" barGap={5} maxBarSize={38}>
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis dataKey="name" tick={{ fill: "var(--muted)" }} axisLine={false} tickLine={false} tickMargin={9} />
                    <YAxis tick={{ fill: "var(--muted)" }} axisLine={false} tickLine={false} tickMargin={8} width={49} tickFormatter={(value) => compactNumber.format(value)} />
                    <Tooltip
                      formatter={(value, name) => [fmt(value), name]}
                      contentStyle={TOOLTIP_STYLE}
                      cursor={{ fill: "var(--hover)" }}
                    />
                    <Legend iconType="circle" iconSize={8} itemSorter={null} />
                    <Bar name="Ingresos" dataKey="ingresos" fill="var(--chart-income)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar name="Egresos" dataKey="egresos" fill="var(--chart-expense)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={styles.chartCard}>
              <h2 className={styles.chartTitle}>Egresos por categoría</h2>
              <p className={styles.chartPeriod}>{monthLabel}</p>
              {!monthData ? (
                <p className={styles.emptyChart}>Cargando…</p>
              ) : !transactions ? (
                <p className={styles.emptyChart}>No se pudieron cargar los egresos.</p>
              ) : expenseByCategory.length === 0 ? (
                <p className={styles.emptyChart}>Sin egresos registrados este mes.</p>
              ) : (
                <div className={styles.breakdown}>
                  <div className={styles.chartContainer}>
                    <ResponsiveContainer width="100%" height={212}>
                      <PieChart>
                        <Pie
                          data={expenseByCategory}
                          innerRadius="60%"
                          outerRadius="92%"
                          paddingAngle={3}
                          stroke="none"
                          dataKey="value"
                          isAnimationActive={false}
                        >
                          {expenseByCategory.map(({ name }, i) => (
                            <Cell key={name} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => [fmt(value), "Egreso"]}
                          contentStyle={TOOLTIP_STYLE}
                          itemStyle={{ color: "var(--foreground)" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className={styles.legend} aria-label="Distribución de egresos">
                    {expenseByCategory.map(({ name, value }, i) => (
                      <li key={name} className={styles.legendItem}>
                        <span className={styles.swatch} style={{ backgroundColor: COLORS[i % COLORS.length] }} aria-hidden="true" />
                        <span className={styles.legendName}>{name}</span>
                        <span className={styles.share}>{totalGastos ? Math.round((value / totalGastos) * 100) : 0}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

      </main>
    </>
  );
}
