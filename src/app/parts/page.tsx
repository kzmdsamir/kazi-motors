import type { Metadata } from "next";
import { Hero } from "@/components/Hero";
import { Catalog } from "@/components/Catalog";
import { ChassisFinder } from "@/components/ChassisFinder";
import { HowToOrder } from "@/components/HowToOrder";
import { Dholaikhal, WhyUs } from "@/components/InfoSections";

export const metadata: Metadata = {
  title: "Car Parts | KZ MOTORS",
  description:
    "Genuine Japanese reconditioned car parts in Dhaka, Bangladesh — engines, gearboxes, suspension, brakes, electrical, AC, body parts, lights, and hybrid parts for Axio, Premio, Allion, Corolla, Noah, and Hiace. Prices confirmed on enquiry.",
};

/**
 * The car-parts experience, moved here from the old single-page home:
 * the 32-part catalogue, enquiry list, chassis finder and EN/BN toggle
 * work exactly as before.
 */
export default function PartsPage() {
  return (
    <div id="top">
      <Hero />
      <Catalog />
      <ChassisFinder />
      <HowToOrder />
      <Dholaikhal />
      <WhyUs />
    </div>
  );
}
