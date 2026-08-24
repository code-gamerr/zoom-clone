"use client";

import dynamic from "next/dynamic";

const ProductsPage = dynamic(() => import("@/routes/ProductsPage"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading products…
    </div>
  ),
});

export default function Page() {
  return <ProductsPage />;
}
