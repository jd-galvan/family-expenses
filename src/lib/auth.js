import "server-only";

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, lte } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { appCredentials, appSessions } from "@/db/schema";

const deriveKey = promisify(scrypt);
const scryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const sessionCookie = "family_expenses_session";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, 64, scryptOptions);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function getPasswordHash() {
  const [credential] = await db.select({ hash: appCredentials.passwordHash })
    .from(appCredentials)
    .where(eq(appCredentials.id, 1));
  return credential?.hash;
}

export async function verifyPassword(password, hash) {
  const [algorithm, salt, key] = hash.split(":");
  if (algorithm !== "scrypt" || !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(key)) {
    return false;
  }
  const candidate = await deriveKey(password, Buffer.from(salt, "hex"), 64, scryptOptions);
  return timingSafeEqual(candidate, Buffer.from(key, "hex"));
}

export async function createSession(database = db) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + sessionLifetime);
  await database.delete(appSessions).where(lte(appSessions.expiresAt, now));
  await database.insert(appSessions).values({ tokenHash: hashToken(token), expiresAt });
  return { token, expiresAt };
}

export async function registerPassword(password, defaultCurrency) {
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const [credential] = await tx.insert(appCredentials).values({ passwordHash, defaultCurrency })
      .onConflictDoNothing()
      .returning({ id: appCredentials.id });
    if (!credential) return null;
    return createSession(tx);
  });
}

async function readSessionToken() {
  const token = (await cookies()).get(sessionCookie)?.value;
  return /^[\w-]{43}$/.test(token ?? "") ? token : null;
}

async function getSession() {
  const token = await readSessionToken();
  if (!token) return null;
  const [session] = await db.select({ defaultCurrency: appCredentials.defaultCurrency })
    .from(appSessions)
    .innerJoin(appCredentials, eq(appSessions.credentialId, appCredentials.id))
    .where(and(eq(appSessions.tokenHash, hashToken(token)), gt(appSessions.expiresAt, new Date())));
  return session ?? null;
}

export async function hasSession() {
  return Boolean(await getSession());
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/");
  return session;
}

export function withSession(handler) {
  return async (request, context) => {
    if (!await hasSession()) {
      return NextResponse.json({ error: "Inicia sesión para continuar." }, {
        status: 401,
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    if (request.method !== "GET" && isCrossOrigin(request)) {
      return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
    }

    const response = await handler(request, context);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  };
}

export function isCrossOrigin(request) {
  const site = request.headers.get("sec-fetch-site");
  return site === "cross-site" || site === "same-site";
}

export function setSessionCookie(response, { token, expiresAt }) {
  response.cookies.set(sessionCookie, token, { ...cookieOptions, expires: expiresAt });
}

export async function destroySession(response) {
  const token = await readSessionToken();
  if (token) await db.delete(appSessions).where(eq(appSessions.tokenHash, hashToken(token)));
  response.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
}
