import { Card, PageTitle } from "@/components/ui";
import { ImportForm } from "../ImportForm";

export default function Page() {
  return (
    <>
      <PageTitle>Gestion des devis transport</PageTitle>
      <Card title="Importation des devis transport">
        <div className="box-divider m-a-0" />
        <ImportForm />
      </Card>
    </>
  );
}
