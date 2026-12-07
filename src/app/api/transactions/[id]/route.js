import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { withSession } from "@/lib/auth";
import { eq } from "drizzle-orm";

export const DELETE = withSession(async (_request, { params }) => {
  const { id } = await params;
  await db.delete(transactions).where(eq(transactions.id, Number(id)));
  return NextResponse.json({ ok: true });
});
