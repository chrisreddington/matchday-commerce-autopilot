import Storefront from "./storefront";
import { auth } from "@/auth";
import {
  getAppDatabase,
  listPublishedInsights,
  listStorefrontProducts,
  listStorefrontCampaigns,
} from "@/lib/db";
import { getFanPreferences } from "@/lib/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
      insights={listPublishedInsights(getAppDatabase(), {
        teamCode: preferences?.favoriteTeamCode ?? null,
      })}
      products={listStorefrontProducts(getAppDatabase())}
      user={session?.user ?? null}
    />
  );
}
