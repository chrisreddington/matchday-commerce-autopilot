import Storefront from "./storefront";
import { getAppDatabase, listStorefrontCampaigns } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function Home() {
  return <Storefront campaigns={listStorefrontCampaigns(getAppDatabase())} />;
}
