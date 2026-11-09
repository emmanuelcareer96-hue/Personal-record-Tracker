import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/services/auth-user";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authData = await getAuthenticatedUser();

  if (!authData?.user) {
    redirect("/login");
  }

  return (
    <DashboardShell user={{ email: authData.user.email }} profile={authData.profile as any}>
      {children}
    </DashboardShell>
  );
}
