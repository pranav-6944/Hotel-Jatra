import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getPublicSettings } from "@/lib/reservations-service";
import { AdminRegisterClient } from "@/components/AdminRegisterClient";
import { SiteFooter, SiteHeader } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function AdminRegisterPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin");
  const settings = await getPublicSettings();

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <AdminRegisterClient />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
