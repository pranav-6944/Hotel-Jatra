import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getPublicSettings } from "@/lib/reservations-service";
import { AdminLoginClient } from "@/components/AdminLoginClient";
import { SiteFooter, SiteHeader } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin");
  const settings = await getPublicSettings();

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <AdminLoginClient />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
