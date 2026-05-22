import { requireAuth } from "@/lib/admin";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAuth();

  return (
    <div className="h-screen bg-background grain-bg flex overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header userName={profile.name} />
        <main className="flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
