import { cookies } from "next/headers";
import MatchdayDashboard, { SessionPayload } from "../matchday-dashboard";
import {
  getAppDatabase,
  getUserBySessionToken,
  listCampaignsForTenant,
} from "@/lib/db";
import { sessionCookieName, toPublicUser } from "@/lib/http-auth";

export default async function AdminPage() {
  const initialSession = await getInitialSession();

  return <MatchdayDashboard initialSession={initialSession} />;
}

async function getInitialSession(): Promise<SessionPayload> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value ?? null;
  const user = getUserBySessionToken(getAppDatabase(), token);

  if (!user) {
    return { user: null, campaigns: [] };
  }

  return {
    user: toPublicUser(user),
    campaigns: listCampaignsForTenant(getAppDatabase(), user.tenantId),
  };
}
