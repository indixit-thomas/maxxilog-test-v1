import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { sealData, unsealData } from "iron-session";

export const SESSION_COOKIE = "mx_session";
const MAX_AGE = 60 * 60 * 8; // 8 h

export type Session = { userId: number; role: "admin" | "adherent"; exp: number; /** admin : adhérent (jc) dont il consulte l'espace */ actAs?: number };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET manquant (32 caractères minimum)");
  return s;
}

export async function readSession(): Promise<Session | null> {
  await connection(); // la session dépend de la requête et de l'heure : jamais de pré-rendu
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

async function writeSession(s: Session) {
  const value = await sealData(s, { password: secret(), ttl: MAX_AGE });
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE,
  });
}

export async function createSession(userId: number, role: Session["role"]) {
  await writeSession({ userId, role, exp: Date.now() + MAX_AGE * 1000 });
}

/** Change l'adhérent consulté par un admin (undefined pour revenir à l'administration). */
export async function setActAs(actAs: number | undefined) {
  const s = await readSession();
  if (!s) return;
  await writeSession({ ...s, actAs });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}
