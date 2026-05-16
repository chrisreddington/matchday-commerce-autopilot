import MatchdayDashboard, { SessionPayload } from "../matchday-dashboard";
import {
  getAppDatabase,
  getTenantNameById,
  listCampaignsForTenant,
} from "@/lib/db";
import { requireAdmin } from "@/lib/authz";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  const initialSession = await getInitialSession();

  return <MatchdayDashboard initialSession={initialSession} />;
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
  };
}
