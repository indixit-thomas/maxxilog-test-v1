"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { importVisual } from "./actions";

type Result = { name: string; ok: boolean; msg: string };

/** Envoi des visuels un par un (un fichier par requête, pour rester sous la taille maximale). */
export function VisualImport() {
  const router = useRouter();
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  async function send(files: FileList | null) {
    if (!files?.length) return;
    const out: Result[] = [];
    let i = 0;
    for (const f of Array.from(files)) {
      setBusy(`Envoi ${++i} / ${files.length} : ${f.name}`);
      const fd = new FormData(); fd.set("file", f);
      try { out.push(await importVisual(fd)); } catch { out.push({ name: f.name, ok: false, msg: "échec de l'envoi" }); }
      setResults([...out]);
    }
    setBusy(null);
    router.refresh();
  }
  const ok = results.filter((r) => r.ok).length;
  return (
    <div className="px-8 py-5 text-[14px]">
      <label className="block">Fichiers d&apos;images (sélection multiple possible)
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={!!busy} className="mt-2 block"
          onChange={(e) => { void send(e.target.files); e.target.value = ""; }} />
      </label>
      {busy && <p className="mt-3 text-brand">{busy}…</p>}
      {results.length > 0 && !busy && (
        <div role="status" className="mt-4">
          <p className="font-semibold">{ok} visuel{ok > 1 ? "s" : ""} importé{ok > 1 ? "s" : ""}, {results.length - ok} ignoré{results.length - ok > 1 ? "s" : ""}.</p>
          <ul className="mt-2 max-h-[240px] overflow-auto">
            {results.map((r, i) => <li key={i} className={r.ok ? "text-[#16775f]" : "text-red"}>{r.ok ? "✓" : "✗"} {r.name} : {r.msg}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
