import { sql } from "drizzle-orm";
import { check, integer, pgTable, serial, text, numeric, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { SETUP_CURRENCIES } from "../lib/currencies.js";

export const transactionTypeEnum = pgEnum("transaction_type", ["expense", "income"]);
export const appCurrencyEnum = pgEnum("app_currency", SETUP_CURRENCIES.map(({ code }) => code));

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: transactionTypeEnum("type").notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  type: transactionTypeEnum("type").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  categoryId: serial("category_id").references(() => categories.id),
  description: text("description"),
  date: timestamp("date").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Saldo inicial por mes. Solo Abril 2026 se ingresa manualmente;
// los meses siguientes se calculan automáticamente al cargar el dashboard.
export const monthlyBalances = pgTable("monthly_balances", {
  id: serial("id").primaryKey(),
  month: text("month").notNull().unique(), // formato "YYYY-MM"
  initialBalance: numeric("initial_balance", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const appCredentials = pgTable("app_credentials", {
  id: integer("id").primaryKey().default(1),
  passwordHash: text("password_hash").notNull(),
  defaultCurrency: appCurrencyEnum("default_currency"),
}, (table) => [check("app_credentials_singleton", sql`${table.id} = 1`)]);

export const appSessions = pgTable("app_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  credentialId: integer("credential_id").notNull().default(1)
    .references(() => appCredentials.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
