"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fetchWithSession } from "@/lib/fetchWithSession";
import styles from "./categories.module.css";

export default function Categories({ initialType }) {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [activeTab, setActiveTab] = useState(initialType);

  useEffect(() => {
    async function fetchCategories() {
      const res = await fetchWithSession("/api/categories");
      if (!res.ok) return;
      setCategories(await res.json());
      setLoading(false);
    }

    fetchCategories();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newName.trim()) return;

    const res = await fetchWithSession("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), type: activeTab }),
    });

    if (res.ok) {
      const created = await res.json();
      setCategories((prev) => [...prev, created]);
      setNewName("");
    }
  }

  async function handleDelete(id) {
    const res = await fetchWithSession(`/api/categories/${id}`, { method: "DELETE" });
    if (res.ok) setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  const filtered = categories.filter((c) => c.type === activeTab);
  const transactionName = activeTab === "income" ? "ingreso" : "egreso";

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button onClick={() => router.push("/dashboard")} className={styles.backButton}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Resumen familiar
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <h1 className={styles.title}>Categorías</h1>
        <div className={styles.actions}>
          <div className={styles.tabs}>
            <button
              className={styles.tab}
              aria-pressed={activeTab === "expense"}
              onClick={() => setActiveTab("expense")}
            >
              Egresos
            </button>
            <button
              className={styles.tab}
              aria-pressed={activeTab === "income"}
              onClick={() => setActiveTab("income")}
            >
              Ingresos
            </button>
          </div>
          <Link href={`/transactions?type=${activeTab}`} className={styles.registerLink}>
            Registrar {transactionName}
          </Link>
        </div>

        <section className={styles.panel} aria-label="Gestionar categorías">
          <form onSubmit={handleAdd} className={styles.addForm}>
            <input
              type="text"
              aria-label="Nombre de la categoría"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={`Nueva categoría de ${transactionName}...`}
              className={styles.input}
            />
            <button type="submit" className={styles.addButton} disabled={!newName.trim()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Agregar
            </button>
          </form>

          {loading ? (
            <p className={styles.empty}>Cargando...</p>
          ) : filtered.length === 0 ? (
            <p className={styles.empty}>Sin categorías aún. Agrega una arriba.</p>
          ) : (
            <ul className={styles.list} data-type={activeTab}>
              {filtered.map((cat) => (
                <li key={cat.id} className={styles.item}>
                  <span className={styles.cardName}>{cat.name}</span>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className={styles.deleteButton}
                    aria-label="Eliminar"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6M14 11v6" />
                      <path d="M9 6V4h6v2" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
