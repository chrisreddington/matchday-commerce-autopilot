import MatchdayDashboard from "../matchday-dashboard";
import type { SessionPayload } from "../matchday-dashboard";
import TopNavigation from "../components/shell/top-navigation";
import {
  getAppDatabase,
  getTenantNameById,
  listCampaignsForTenant,
  listInsightsForTenant,
  listProductsForTenant,
} from "@/lib/db";
import { requireAdmin } from "@/lib/authz";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  const initialSession = await getInitialSession();

  return (
    <>
      <TopNavigation user={initialSession.user} variant="admin" />
      <MatchdayDashboard initialSession={initialSession} />
    </>
  );
}

async function getInitialSession(): Promise<SessionPayload> {
  const user = await requireAdmin();

  if (!user.tenantId) {
    redirect("/");
  }

  const db = getAppDatabase();

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      tenantName: getTenantNameById(db, user.tenantId),
    },
    campaigns: listCampaignsForTenant(db, user.tenantId),
    insights: listInsightsForTenant(db, user.tenantId),
    products: listProductsForTenant(db, user.tenantId),
  };
}
