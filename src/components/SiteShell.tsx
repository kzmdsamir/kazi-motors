"use client";

import { useState, type ReactNode } from "react";
import { AppProvider } from "@/context/AppContext";
import { Header } from "@/components/Header";
import { ClosingBell } from "@/components/ClosingBell";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { CompareDrawer } from "@/components/CompareDrawer";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { Toast } from "@/components/Toast";

export function SiteShell({ children }: { children: ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false);
  return (
    <AppProvider>
      <Header onOpenCart={() => setCartOpen(true)} />
      <ClosingBell />
      <main>{children}</main>
      <Footer />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <CompareDrawer />
      <WhatsAppFloat hidden={cartOpen} />
      <Toast />
    </AppProvider>
  );
}
