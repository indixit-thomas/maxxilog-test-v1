import Link from "next/link";

/** Fiche « Visualisation » d'origine : tableau titre/valeur, puis Retour · Edition · Supprimer. */
export function Show({ title, rows, back, edit, del }: {
  title: string; rows: [React.ReactNode, React.ReactNode][]; back: string; edit: string; del: React.ReactNode;
}) {
  return (
    <div className="padding">
      <div className="box">
        <div className="box-header row"><div className="col-md-6"><h2>{title}</h2></div><div className="col-md-6 text-right" /></div>
        <div className="box-divider m-a-0" />
        <div className="box-body">
          <table className="table"><tbody>
            {rows.map(([k, v], i) => <tr key={i}><th>{k}</th><td>{v}</td></tr>)}
          </tbody></table>
        </div>
        <div className="box-footer">
          <div className="row">
            <div className="offset-6 col-2"><Link href={back}><button className="btn dark-white p-x-md" type="button">Retour</button></Link></div>
            <div className="col-2"><Link href={edit}><button className="btn btn-danger p-x-md" type="button">Edition</button></Link></div>
            <div className="col-2">{del}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Encadré de formulaire d'origine (« Ajout de… » / « Edition de… »). */
export function FormBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="padding">
      <div className="box">
        <div className="box-header row"><div className="col-md-6"><h2>{title}</h2></div><div className="col-md-6 text-right" /></div>
        <div className="box-divider m-a-0" />
        <div className="box-body">{children}</div>
      </div>
    </div>
  );
}
