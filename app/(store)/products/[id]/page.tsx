import { getCatalog } from "@/lib/catalog";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SingleProductView from "@/components/sections/SingleProductView";
import { buildLiveProductDetail, getProductById } from "@/data/products";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const catalog = await getCatalog();
  const product = catalog ? catalog.products.find(p => p.id === id) : getProductById(id);
  if (!product) return {};

  return {
    title: `${product.name} | DETARA`,
    description: product.description,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const catalog = await getCatalog();
  const product = catalog
    ? (() => {
        const live = catalog.products.find(p => p.id === id);
        return live ? buildLiveProductDetail(live, catalog.products) : undefined;
      })()
    : getProductById(id);
  if (!product) notFound();

  return (
    <main className="bg-cream pt-[57px] lg:pt-[106px]">
      <SingleProductView key={product.id} product={product} />
    </main>
  );
}
