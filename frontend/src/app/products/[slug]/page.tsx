import { redirect } from "next/navigation";
import { resolveMarketingProductPath } from "@/lib/marketingRoutes";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const target = resolveMarketingProductPath(`/products/${slug}`);
  redirect(target);
}
