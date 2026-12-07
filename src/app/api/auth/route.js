import { NextResponse } from "next/server";
import {
  createSession,
  destroySession,
  getPasswordHash,
  isCrossOrigin,
  registerPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { SETUP_CURRENCIES } from "@/lib/currencies";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/passwordPolicy";

function authResponse(body, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function readAuthInput(request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return {};
  const body = await request.json().catch(() => null);
  const password = body?.password;
  return {
    password: typeof password === "string" && password.length <= MAX_PASSWORD_LENGTH ? password : null,
    defaultCurrency: body?.defaultCurrency,
  };
}

export async function POST(request) {
  if (isCrossOrigin(request)) return authResponse({ error: "Solicitud no permitida." }, 403);
  const { password } = await readAuthInput(request);
  if (!password) return authResponse({ error: "Introduce una contraseña válida." }, 400);

  const hash = await getPasswordHash();
  if (!hash) return authResponse({ error: "Primero debes crear la contraseña." }, 409);

  if (!await verifyPassword(password, hash)) {
    return authResponse({ error: "Contraseña incorrecta." }, 401);
  }

  const response = authResponse({ ok: true });
  setSessionCookie(response, await createSession());
  return response;
}

export async function PUT(request) {
  if (isCrossOrigin(request)) return authResponse({ error: "Solicitud no permitida." }, 403);
  const { password, defaultCurrency } = await readAuthInput(request);
  if (!password?.trim() || password.length < MIN_PASSWORD_LENGTH) {
    return authResponse({
      error: `Usa una contraseña de entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.`,
    }, 400);
  }

  const alreadyConfigured = () => authResponse({
    error: "Ya se configuró la contraseña. Inicia sesión para continuar.",
  }, 409);
  if (await getPasswordHash()) return alreadyConfigured();
  if (!SETUP_CURRENCIES.some(({ code }) => code === defaultCurrency)) {
    return authResponse({ error: "Elige soles peruanos, dólares estadounidenses o euros." }, 400);
  }
  const session = await registerPassword(password, defaultCurrency);
  if (!session) return alreadyConfigured();

  const response = authResponse({ ok: true }, 201);
  setSessionCookie(response, session);
  return response;
}

export async function DELETE(request) {
  if (isCrossOrigin(request)) return authResponse({ error: "Solicitud no permitida." }, 403);
  const response = authResponse({ ok: true });
  await destroySession(response);
  return response;
}
