"use client";
import { useTransition } from "react";
import { deletePack } from "./actions";

/** Icône de suppression d'une campagne sans commande (pack_admin/index.html.twig). */
export function DeletePack({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <a className="edit" href="#" title="Supprimer la campagne" aria-disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        if (pending || !confirm("Êtes-vous sûr de vouloir supprimer cette campagne ?")) return;
        start(async () => { const r = await deletePack(id); alert(r.error ?? "La campagne a été supprimée."); });
      }}>
      <i className="fa fa-fw fa-ban text-lg text-warn" />
    </a>
  );
}
