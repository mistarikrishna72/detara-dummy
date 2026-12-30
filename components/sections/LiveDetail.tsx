"use client";

import Link from "next/link";
import { useState } from "react";
import type { LiveProduct } from "@/lib/catalog";
import { catalogLabel, useCurrency } from "@/lib/currency";
import SkeletonImage from "@/components/ui/SkeletonImage";
import TrustBar from "./TrustBar";
import Support from "./Support";

export default function LiveDetail({product}: {product: LiveProduct}) {
  const [image, setImage] = useState(0);
  const [sku, setSku] = useState(product.variants[0]?.sku);
  const variant = product.variants.find(v => v.sku === sku) ?? product.variants[0];
  const stock = variant?.stock ?? product.stock;
  const currency = useCurrency();
  return (
    <main className="bg-cream pt-[57px] text-ink lg:pt-[106px]">
      <div className="mx-auto max-w-[1440px] px-5 py-10 lg:px-12">
        <Link className="text-sm underline" href={"/collections/" + product.categorySlug}>
          {product.categoryName}
        </Link>
        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <div>
            <div className="relative aspect-square bg-white">
              <SkeletonImage key={image} src={product.images[image] ?? product.image} alt={product.name}
                fill sizes="(min-width:1024px) 50vw, 100vw" className="object-contain" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.images.length > 1 && product.images.map((src,i) => (
                <button key={i} onClick={() => setImage(i)} aria-label={"View image " + (i+1)}
                  aria-pressed={i === image} className="relative size-20 border aria-pressed:border-ink">
                  <SkeletonImage src={src} alt="" fill sizes="80px" className="object-contain"/>
                </button>
              ))}
            </div>
          </div>
          <section className="space-y-6 lg:p-10">
            <h1 className="font-serif text-4xl">{product.name}</h1>
            <p className="whitespace-pre-line">{product.description}</p>
            <p aria-live="polite" className="text-2xl">
              {catalogLabel({prices: product.prices, variantGBP: variant?.price}, currency)}
            </p>
            {variant ? (
              <label className="block text-sm">Choose a combination
                <select className="mt-2 block w-full border border-line bg-white p-3"
                  value={variant.sku} onChange={e => setSku(e.target.value)}>
                  {product.variants.map(v => (
                    <option key={v.sku} value={v.sku}>
                      {[v.metal, v.diamond_type, v.carat && v.carat + " ct", v.ring_size && "Size " + v.ring_size,
                        v.shape, v.setting_type, v.sku, !v.stock && "Out of stock"].filter(Boolean).join(" / ")}
                    </option>
                  ))}
                </select>
              </label>
            ) : <p>{[product.spec, ...product.diamonds, product.carat].filter(Boolean).join(" / ")}</p>}
            <p aria-live="polite">{stock ? stock + " in stock" : "Out of stock"}</p>
            <Link href="/contact" className="block bg-ink p-4 text-center text-cream">Contact us</Link>
          </section>
        </div>
      </div>
      <TrustBar />
      <Support />
    </main>
  );
}
