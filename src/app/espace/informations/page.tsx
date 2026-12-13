import { Suspense } from "react";
import Link from "next/link";
import { Flash } from "@/components/orig/Flash";
import { getMember } from "@/lib/member";
import { getCurrentUser } from "@/lib/auth";
import { getMemberAccess } from "@/lib/admin-members";
import { q } from "@/lib/jc";
import { title } from "@/lib/text";
import { DelegationForm, PrefsForm } from "./Forms";

const Note = () => <div className="note">Pour toute modification, merci de contacter le service support.</div>;

async function Content() {
  const m = await getMember();
  // Identifiant de connexion réel : l'e-mail du compte (celui de l'adhérent quand un admin consulte son espace).
  const login = m.asAdmin ? (await getMemberAccess(m.jcUserId))?.email ?? null : (await getCurrentUser()).email;
  const uid = m.jcUserId;
  const [[u], stores, reps, points] = await Promise.all([
    q<{ username: string; name: string; surnames: string | null; email: string | null; phone_number: string | null; cellphone: string | null; fax: string | null;
        accept_email: boolean; accept_sms: boolean; is_substitute: boolean | null; substitute: string | null }>(
      `select username, name, surnames, email, phone_number, cellphone, fax, coalesce(accept_email, false) accept_email,
              coalesce(accept_sms, false) accept_sms, is_substitute, substitute from jc."user" where id = $1`, [uid]),
    q<{ id: number; company: string; name: string; address: string | null; zip_code: string | null; city: string | null; phone_number: string | null; email: string | null }>(
      `select s.id, c.name company, s.name, s.address, s.zip_code, s.city, s.phone_number, s.email from jc.stores s
         join jc.companies c on c.id = s.company_id and c.is_active join jc.user_company uc on uc.company_id = c.id and uc.user_id = $1
        where s.is_active order by c.id, s.id`, [uid]),
    // Repiquages sélectionnables par l'adhérent : neutres d'abord, puis ceux au choix de l'adhérent (tri type puis nom).
    q<{ type: string; name: string; is_for_all: boolean; stores: string }>(
      `select t.name type, r.name, coalesce(r.is_for_all, false) is_for_all,
              (select string_agg(s2.name, ' , ' order by s2.id) from jc.repiquages_stores rs2 join jc.stores s2 on s2.id = rs2.store_id where rs2.repiquage_id = r.id) stores
         from jc.repiquages r join jc.repiquage_types t on t.id = r.repiquage_type_id
        where r.is_active and (t.code = 'NEUTRE' or t.is_member_choice) and exists (
          select 1 from jc.repiquages_stores rs join jc.stores s on s.id = rs.store_id and s.is_active
            join jc.companies c on c.id = s.company_id and c.is_active join jc.user_company uc on uc.company_id = c.id and uc.user_id = $1
           where rs.repiquage_id = r.id)
        order by (t.code <> 'NEUTRE'), t.name, r.name`, [uid]),
    q<{ type: string | null; name: string; address: string | null; zip_code: string | null; city: string | null; contact_name: string | null; phone_number: string | null; comment: string | null }>(
      `select t.label type, dp.name, dp.address, dp.zip_code, dp.city, dp.contact_name, dp.phone_number, dp.comment
         from jc.delivery_points dp left join jc.delivery_point_type t on t.id = dp.delivery_point_type_id
        where dp.is_active and exists (
          select 1 from jc.delivery_point_store dps join jc.stores s on s.id = dps.store_id and s.is_active
            join jc.companies c on c.id = s.company_id and c.is_active join jc.user_company uc on uc.company_id = c.id and uc.user_id = $1
           where dps.delivery_point_id = dp.id)
        order by dp.delivery_point_type_id, dp.pdl_company, dp.code`, [uid]),
  ]);
  return (
    <>
      <section id="coordonnees">
        <div className="row">
          <div className="col-xs-12 col-md-6">
            <h2>Informations adhérent</h2>
            <div className="box p-a-md">
              <ul className="list-unstyled">
                <li>Nom : <span>{title(u.name)}</span></li>
                <li>Prénoms : <span>{title(u.surnames)}</span></li>
                <li>E-mail : <span>{u.email}</span></li>
                <li>Tél. fixe : <span>{u.phone_number}</span></li>
                {u.cellphone && <li>Tél. portable : <span>{u.cellphone}</span></li>}
                {u.fax && <li>Fax : <span>{u.fax}</span></li>}
              </ul>
              <Note />
              <PrefsForm mail={u.accept_email} sms={u.accept_sms} />
            </div>
          </div>
          <div className="col-xs-12 col-md-6">
            <h2>Informations de délégation</h2>
            <DelegationForm isSub={!!u.is_substitute} substitute={u.substitute ?? ""} />
          </div>
        </div>
      </section>
      <section id="acces">
        <div className="row"><div className="col-12">
          <h2>Accès au compte</h2>
          <div className="box p-a-md"><div className="row">
            <div className="col-md-8">
              {login
                ? <>Afin de vous connecter à votre compte, l&apos;identifiant <b>{login}</b> vous a été attribué automatiquement par le système.<br /><br /></>
                : <>Cet adhérent n&apos;a pas encore d&apos;accès à la plateforme.<br /><br /></>}
              {m.asAdmin
                ? <>Pour lui créer un accès ou réinitialiser son mot de passe, <Link href={`/utilisateurs/adherents/${m.jcUserId}`} className="bleu"><b>ouvrez sa fiche adhérent.</b></Link></>
                : <>Vous pouvez cependant <strong>modifier votre mot de passe</strong> en <Link href="/mot-de-passe" className="bleu"><b>cliquant ici.</b></Link></>}
            </div>
            <div className="col-md-4 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="img-responsive" src="/img/joueclub-password.svg" alt="Récupérer son mot de passe sécurisé" />
            </div>
          </div></div>
        </div></div>
      </section>
      <section id="societes-magasins">
        <div className="row"><div className="col-12">
          <h2>Sociétés et magasins</h2>
          <div className="box p-a-md"><div className="row">
            {stores.map((s) => (
              <div key={s.id} className="col-md-4">
                <h3>Société : {title(s.company)}</h3>
                <ul className="list-unstyled">
                  <li>Magasin(s) : <span>{title(s.name)}</span></li>
                  <li>Adresse magasin : <span>{title(s.address)}</span></li>
                  <li>CP magasin : <span>{s.zip_code}</span></li>
                  <li>Ville magasin : <span>{title(s.city)}</span></li>
                  <li>Tél. magasin : <span>{s.phone_number ?? ""}</span></li>
                  <li>E-mail magasin : <span>{s.email ?? ""}</span></li>
                </ul>
              </div>
            ))}
            <div className="col-12"><Note /></div>
          </div></div>
        </div></div>
      </section>
      <section id="repiquage">
        <div className="row"><div className="col-12">
          <h2>Options de repiquage disponibles</h2>
          <div className="box p-a-md"><div className="row">
            <div className="col-12"><div className="table-responsive">
              <table className="table table-striped">
                <thead><tr><th scope="col">Type</th><th scope="col">Nom repiquage</th><th scope="col">Magasins concernés</th></tr></thead>
                <tbody>{reps.map((r, i) => <tr key={i}><td>{r.type}</td><td>{r.name}</td><td>{r.is_for_all ? "Tous les magasins" : r.stores}</td></tr>)}</tbody>
              </table>
            </div></div>
            <div className="col-12"><Note /></div>
          </div></div>
        </div></div>
      </section>
      <section id="livraison">
        <div className="row"><div className="col-12">
          <h2>Points de livraison spécifiques à l&apos;adhérent</h2>
          <div className="box p-a-md"><div className="row">
            <div className="col-12"><div className="table-responsive">
              <table className="table table-striped">
                <thead><tr><th scope="col">Type</th><th scope="col">Nom point de livraison</th><th scope="col">Adresse point de livraison</th>
                  <th scope="col">Contact</th><th scope="col">Téléphone</th><th scope="col">Commentaire</th></tr></thead>
                <tbody>{points.map((p, i) => (
                  <tr key={i}><td>{p.type}</td><td>{title(p.name)}</td><td>{title(p.address)},  {p.zip_code} {title(p.city)}</td>
                    <td>{p.contact_name}</td><td>{p.phone_number}</td><td>{p.comment}</td></tr>
                ))}</tbody>
              </table>
            </div></div>
            <div className="col-12"><Note /></div>
          </div></div>
        </div></div>
      </section>
    </>
  );
}

export default function Informations() {
  return (
    <div id="page-informations" className="padding">
      <div className="row"><div className="col-12">
        <h1>Mes informations</h1>
        <div className="nav-active-border bottom box p-a-md hidden-md-down">
          <div className="nav nav-md">
            <a className="nav-link" href="#coordonnees">Vos coordonnées</a>
            <a className="nav-link" href="#acces">Accès au compte</a>
            <a className="nav-link" href="#societes-magasins">Sociétés et magasins</a>
            <a className="nav-link" href="#repiquage">Options de repiquage</a>
            <a className="nav-link" href="#livraison">Points de livraison</a>
          </div>
        </div>
      </div></div>
      <Flash />
      <Suspense fallback={<p>Chargement…</p>}><Content /></Suspense>
    </div>
  );
}
