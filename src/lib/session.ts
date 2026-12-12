import "server-only";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";

export const SESSION_COOKIE = "mx_session";
const MAX_AGE = 60 * 60 * 8; // 8 h

export type Session = { userId: number; role: "admin" | "adherent"; exp: number };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET manquant (32 caractères minimum)");
  return s;
}

export async function readSession(): Promise<Session | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const s = await unsealData<Session>(raw, { password: secret(), ttl: MAX_AGE });
    if (!s.userId || s.exp < Date.now()) return null;
    return s;
  } catch {
    return null;
  }
}

export async function createSession(userId: number, role: Session["role"]) {
  const value = await sealData({ userId, role, exp: Date.now() + MAX_AGE * 1000 } satisfies Session, { password: secret(), ttl: MAX_AGE });
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}
