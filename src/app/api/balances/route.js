import { NextResponse } from "next/server";
import { db } from "@/db";
import { monthlyBalances, transactions } from "@/db/schema";
import { withSession } from "@/lib/auth";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const maxInitialBalance = 9_999_999_999.99;

export const GET = withSession(async (request) => {
  const month = new URL(request.url).searchParams.get("month");
  if (!monthPattern.test(month ?? "")) {
    return NextResponse.json({ error: "Indica un mes válido." }, { status: 400 });
  }

  const [balance] = await db.select()
    .from(monthlyBalances)
    .where(eq(monthlyBalances.month, month))
    .limit(1);

  return NextResponse.json(balance ?? null);
});

export const POST = withSession(async (request) => {
  const { month, initialBalance } = await request.json() ?? {};
  const numericBalance = typeof initialBalance === "number" ||
    (typeof initialBalance === "string" && initialBalance.trim() !== "")
    ? Number(initialBalance)
    : NaN;
  if (typeof month !== "string" || !monthPattern.test(month) ||
      !Number.isFinite(numericBalance) || Math.abs(numericBalance) > maxInitialBalance) {
    return NextResponse.json({ error: "Indica un mes y un saldo inicial válidos." }, { status: 400 });
  }

  return db.transaction(async (tx) => {
    // Solo una solicitud puede establecer el saldo de partida.
    await tx.execute(sql`lock table ${monthlyBalances} in share row exclusive mode`);
    const [existing] = await tx.select().from(monthlyBalances)
      .orderBy(monthlyBalances.month)
      .limit(1);
    if (existing) {
      if (existing.month === month) return NextResponse.json(existing);
      return NextResponse.json({ code: "INITIAL_BALANCE_ALREADY_SET" }, { status: 409 });
    }

    const [balance] = await tx.insert(monthlyBalances)
      .values({ month, initialBalance: String(numericBalance) })
      .returning();

    return NextResponse.json(balance, { status: 201 });
  });
});

export const PUT = withSession(async (request) => {
  const { month } = await request.json() ?? {};
  if (typeof month !== "string" || !monthPattern.test(month)) {
    return NextResponse.json({ error: "Indica un mes válido." }, { status: 400 });
  }

  // Prioriza los meses hasta el solicitado y toma el más reciente.
  const [anchor] = await db.select().from(monthlyBalances)
    .orderBy(sql`(${monthlyBalances.month} <= ${month}) desc`, desc(monthlyBalances.month))
    .limit(1);

  if (!anchor) {
    return NextResponse.json({ code: "INITIAL_BALANCE_REQUIRED" }, { status: 409 });
  }
  if (anchor.month > month) {
    return NextResponse.json({ code: "BALANCE_BEFORE_START" }, { status: 404 });
  }
  if (anchor.month === month) return NextResponse.json(anchor);

  const [total] = await db.select({
    balance: sql`${anchor.initialBalance}::numeric + coalesce(
      sum(case when ${transactions.type} = 'income' then ${transactions.amount} else -${transactions.amount} end), 0
    )`,
  }).from(transactions).where(and(
    gte(transactions.date, new Date(`${anchor.month}-01T00:00:00`)),
    lt(transactions.date, new Date(`${month}-01T00:00:00`)),
  ));

  const [created] = await db.insert(monthlyBalances)
    .values({ month, initialBalance: total.balance })
    .onConflictDoNothing({ target: monthlyBalances.month })
    .returning();

  if (created) return NextResponse.json(created, { status: 201 });

  const [existing] = await db.select().from(monthlyBalances)
    .where(eq(monthlyBalances.month, month))
    .limit(1);

  return NextResponse.json(existing);
});
