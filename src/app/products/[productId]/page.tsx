import { notFound } from "next/navigation";
import { ProductDetail } from "@/app/components/storefront/product-detail";
import { auth } from "@/auth";
import { getAppDatabase, listStorefrontCampaigns } from "@/lib/db";
import { getProductById, listProducts } from "@/lib/products";
import { findUserById } from "@/lib/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function generateStaticParams() {
  return listProducts().map((product) => ({ productId: product.id }));
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const session = await auth();
  const product = getProductById(productId);

  if (!product) {
    notFound();
  }

  const db = getAppDatabase();
  const storedUser = session?.user?.id ? findUserById(db, session.user.id) : null;
  const user = session?.user
    ? {
        id: session.user.id,
        name: storedUser?.name ?? session.user.name,
        role: storedUser?.role ?? session.user.role,
      }
    : null;
  const recommendations = listProducts()
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        (candidate.teamCode === product.teamCode ||
          candidate.collection === product.collection),
    )
    .slice(0, 3);
  const activeCampaign =
    listStorefrontCampaigns(getAppDatabase()).find(
      (campaign) =>
        campaign.featuredProduct.toLowerCase() === product.name.toLowerCase(),
    ) ?? null;

  return (
    <ProductDetail
      activeCampaign={activeCampaign}
      product={product}
      recommendations={recommendations}
      user={user}
    />
  );
}
