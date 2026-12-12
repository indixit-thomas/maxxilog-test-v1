"use client";
import { useActionState } from "react";
import { grantMemberAccess, toggleMemberAccess, type AccessState } from "@/lib/member-access";

type Access = { email: string; actif: boolean; lastLoginAt: Date | null; doitChangerMdp: boolean } | null;

export function AccessPanel({ jcUserId, access }: { jcUserId: number; access: Access }) {
  const [state, action, pending] = useActionState<AccessState, FormData>(grantMemberAccess.bind(null, jcUserId), undefined);
  return (
    <div className="space-y-4 px-4 py-5 text-[14px]">
      {access ? (
        <p>
          Identifiant : <b>{access.email}</b> — compte {access.actif ? <span className="text-[#16775f]">actif</span> : <span className="text-red">désactivé</span>}
          {" — "}{access.lastLoginAt ? `dernière connexion le ${new Date(access.lastLoginAt).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}` : "jamais connecté"}
          {access.doitChangerMdp && " — mot de passe provisoire à changer"}
        </p>
      ) : (
        <p>Cet adhérent n&apos;a pas encore d&apos;accès à la plateforme. Son adresse e-mail sert d&apos;identifiant.</p>
      )}
      <div className="flex flex-wrap gap-4">
        <form action={action}>
          <button disabled={pending} className="btn-outline px-4 py-2 text-[14px]">
            {pending ? "En cours…" : access ? "Réinitialiser le mot de passe" : "Créer l'accès"}
          </button>
        </form>
        {access && (
          <form action={toggleMemberAccess.bind(null, jcUserId)}>
            <button className="px-4 py-2 text-[14px] text-brand underline">{access.actif ? "Désactiver l'accès" : "Réactiver l'accès"}</button>
          </form>
        )}
      </div>
      {state?.error && <p role="alert" className="bg-red/10 px-4 py-3 text-red">{state.error}</p>}
      {state?.ok && <p className="bg-[#e8f5e9] px-4 py-3 text-[#1b5e20]">{state.ok}<br /><span className="text-[12px]">Transmettez-le à l&apos;adhérent : il devra choisir son propre mot de passe à la première connexion.</span></p>}
    </div>
  );
}
