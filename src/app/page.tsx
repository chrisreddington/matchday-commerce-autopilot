import Storefront from "./storefront";
import { auth } from "@/auth";
import { getAppDatabase, listStorefrontCampaigns } from "@/lib/db";
import { getFanPreferences } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await auth();
  const preferences = session?.user?.id
    ? getFanPreferences(getAppDatabase(), session.user.id)
    : null;

  return (
    <Storefront
      campaigns={listStorefrontCampaigns(getAppDatabase())}
      initialFavoriteTeamCode={preferences?.favoriteTeamCode ?? null}
      initialFollowedMatchIds={preferences?.followedMatchIds ?? []}
      user={session?.user ?? null}
    />
  );
}
