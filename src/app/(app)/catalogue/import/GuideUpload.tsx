"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadGuideChunk } from "./actions";

const CHUNK = 3 * 1024 * 1024;

/** Envoi du guide PDF par morceaux de 3 Mo (le fichier d'origine fait environ 25 Mo). */
export function GuideUpload() {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  async function send(f: File | undefined) {
    if (!f) return;
    if (f.size > 100 * 1024 * 1024) return setMsg({ ok: false, text: "Fichier trop volumineux (100 Mo maximum)." });
    const total = Math.ceil(f.size / CHUNK);
    setMsg(null);
    for (let i = 0; i < total; i++) {
      setBusy(`Envoi ${i + 1} / ${total}`);
      const fd = new FormData();
      fd.set("idx", String(i)); fd.set("total", String(total)); fd.set("chunk", f.slice(i * CHUNK, (i + 1) * CHUNK), "part");
      let r: { ok: boolean; msg?: string };
      try { r = await uploadGuideChunk(fd); } catch { r = { ok: false, msg: "Échec de l'envoi, recommencez." }; }
      if (!r.ok) { setBusy(null); return setMsg({ ok: false, text: r.msg ?? "Erreur." }); }
    }
    setBusy(null);
    setMsg({ ok: true, text: "Le guide est en ligne." });
    router.refresh();
  }
  return (
    <div className="px-8 py-5 text-[14px]">
      <label className="block">Fichier PDF du guide
        <input type="file" accept="application/pdf" disabled={!!busy} className="mt-2 block"
          onChange={(e) => { void send(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {busy && <p className="mt-3 text-brand">{busy}…</p>}
      {msg && <p role="status" className={`mt-3 ${msg.ok ? "text-[#16775f]" : "text-red"}`}>{msg.text}</p>}
    </div>
  );
}
