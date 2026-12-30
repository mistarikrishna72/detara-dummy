import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryCatalog from "@/components/sections/CategoryCatalog";
import { getCategory } from "@/lib/category";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const data = await getCategory(category);
  if (!data) return {};

  return {
    title: `${data.title} | DETARA`,
    description: data.description,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const data = await getCategory(category);
  if (!data) notFound();

  return (
    <main className="bg-cream pt-[57px] lg:pt-[106px]">
      <CategoryCatalog key={data.slug} category={data} />
    </main>
  );
}
