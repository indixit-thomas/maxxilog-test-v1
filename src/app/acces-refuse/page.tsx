import { logout } from "@/lib/auth-actions";
export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page">
      <div className="bg-white p-10 text-center">
        <p className="text-lg">L&apos;espace adhérent n&apos;est pas encore disponible dans la version de test.</p>
        <form action={logout}><button className="btn-outline mt-6">Se déconnecter</button></form>
      </div>
    </div>
  );
}
