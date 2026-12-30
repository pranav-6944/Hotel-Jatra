import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getPublicSettings } from "@/lib/reservations-service";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const settings = await getPublicSettings();

  return (
    <AdminDashboardClient
      staffName={session.name}
      staffEmail={session.email}
      staffRole={session.role}
      initialSettings={settings}
    />
  );
}
