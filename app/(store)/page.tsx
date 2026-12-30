import { getCatalog } from "@/lib/catalog";
import Hero from "@/components/sections/Hero";
import TrustBar from "@/components/sections/TrustBar";
import CategoryStrip from "@/components/sections/CategoryStrip";
import JewelleryEdit from "@/components/sections/JewelleryEdit";
import CustomAtelierBanner from "@/components/sections/CustomAtelierBanner";
import BespokeSteps from "@/components/sections/BespokeSteps";
import Verification from "@/components/sections/Verification";
import Support from "@/components/sections/Support";

export default async function Home() {
  const catalog = await getCatalog();
  return (
    <main className="bg-cream">
      <Hero paths={catalog?.links.map(link => link.href)} />
      <TrustBar />
      <CategoryStrip />
      <JewelleryEdit products={catalog?.products.slice(0, 4)} best={catalog?.products.filter(p => p.best).slice(0, 4)} featured={catalog?.products.filter(p => p.featured).slice(0, 4)} />
      <CustomAtelierBanner />
      <BespokeSteps />
      <Verification />
      <Support />
    </main>
  );
}
