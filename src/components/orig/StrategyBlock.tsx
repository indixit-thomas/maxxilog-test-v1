import { currentStrategy } from "@/lib/strategy";
import { visualUrl } from "@/lib/visuals";

/** Stratégie de communication en cours pour un public (bloc des accueils d'origine). */
export async function StrategyBlock({ role }: { role: string }) {
  const s = await currentStrategy(role);
  const src = visualUrl(s?.image);
  if (!src) return null;
  return (
    <div className="bienvenue box p-a-lg text-center">
      <h2 className="aide col-12 text-center m-b-lg">Consultez votre stratégie de communication en cours</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="communication-strategy-img-display" style={{ width: "100%", height: "auto" }} src={src} alt={s!.title} />
    </div>
  );
}
