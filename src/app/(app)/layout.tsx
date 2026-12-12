import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/ui";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div id="top">
      <Sidebar />
      <main className="ml-[240px] min-h-screen pt-6 pr-6">
        {children}
        <Footer />
      </main>
    </div>
  );
}
