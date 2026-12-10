"use client";
import { VehiclesContext } from "@/context/VehiclesContext";
import type { Auction, Vehicle } from "@/lib/types";
import { PartsContext } from "@/context/PartsContext";
import type { Part } from "@/data/products";

import { useState, type ReactNode } from "react";
import { AppProvider } from "@/context/AppContext";
import { Header } from "@/components/Header";
import { ClosingBell } from "@/components/ClosingBell";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { CompareDrawer } from "@/components/CompareDrawer";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { Toast } from "@/components/Toast";

export function SiteShell({ children, parts, vehicles, liveAuctions }: { children: ReactNode; parts: Part[]; vehicles: Vehicle[]; liveAuctions: Auction[] }) {
  const [cartOpen, setCartOpen] = useState(false);
  return (
    <VehiclesContext.Provider value={vehicles}><PartsContext.Provider value={parts}><AppProvider>
      <Header onOpenCart={() => setCartOpen(true)} />
      <ClosingBell auctions={liveAuctions} />
      <main>{children}</main>
      <Footer />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <CompareDrawer />
      <WhatsAppFloat hidden={cartOpen} />
      <Toast />
    </AppProvider></PartsContext.Provider></VehiclesContext.Provider>
  );
}
