"use client";
import { useActionState } from "react";
import { grantMemberAccess, sendWelcome, toggleMemberAccess, type AccessState } from "@/lib/member-access";

type Access = { email: string; actif: boolean; lastLoginAt: Date | null; doitChangerMdp: boolean; invitedAt: Date | null } | null;
const fr = (d: Date) => new Date(d).toLocaleString("fr-FR", { timeZone: "Europe/Paris" });

export function AccessPanel({ jcUserId, access }: { jcUserId: number; access: Access }) {
  const [state, action, pending] = useActionState<AccessState, FormData>(grantMemberAccess.bind(null, jcUserId), undefined);
  const [wState, wAction, wPending] = useActionState<AccessState, FormData>(sendWelcome.bind(null, jcUserId), undefined);
  return (
    <div>
      {access ? (
        <p>
          Identifiant : <b>{access.email}</b> — compte {access.actif ? <span className="text-success">actif</span> : <span className="text-danger">désactivé</span>}
          {" — "}{access.lastLoginAt ? `dernière connexion le ${fr(access.lastLoginAt)}` : "jamais connecté"}
          {access.doitChangerMdp && " — mot de passe provisoire à changer"}
          {access.invitedAt && ` — e-mail de premier accès envoyé le ${fr(access.invitedAt)}`}
        </p>
      ) : (
        <p>Cet adhérent n&apos;a pas encore d&apos;accès à la plateforme. Son adresse e-mail sert d&apos;identifiant : l&apos;e-mail de premier accès lui permet de choisir lui-même son mot de passe.</p>
      )}
      <div className="m-t">
        <form action={wAction} className="d-inline-block m-r-sm m-b-sm">
          <button disabled={wPending} className="btn btn-bleu"><i className="fa fa-paper-plane" />
            {wPending ? "Envoi…" : access?.invitedAt ? "Renvoyer l'e-mail de premier accès" : "Envoyer l'e-mail de premier accès"}
          </button>
        </form>
        <form action={action} className="d-inline-block m-r-sm m-b-sm">
          <button disabled={pending} className="btn btn-bleu-bordure"><i className="fa fa-key" />
            {pending ? "En cours…" : access ? "Mot de passe provisoire (à transmettre soi-même)" : "Créer l'accès avec un mot de passe provisoire"}
          </button>
        </form>
        {access && (
          <form action={toggleMemberAccess.bind(null, jcUserId)} className="d-inline-block m-b-sm">
            <button className="btn btn-link btn-bleu-underline">{access.actif ? "Désactiver l'accès" : "Réactiver l'accès"}</button>
          </form>
        )}
      </div>
      {wState?.error && <p role="alert" className="alert alert-danger">{wState.error}</p>}
      {wState?.ok && <p role="status" className="alert alert-success">{wState.ok}</p>}
      {state?.error && <p role="alert" className="alert alert-danger">{state.error}</p>}
      {state?.ok && <p className="alert alert-success">{state.ok}<br /><small>Transmettez-le à l&apos;adhérent : il devra choisir son propre mot de passe à la première connexion.</small></p>}
    </div>
  );
}
