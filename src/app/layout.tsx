import { getAuctionsAsync, getPartsAsync, getVehiclesAsync } from "@/lib/data";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SiteShell } from "@/components/SiteShell";
import { AuthLanding } from "@/components/AuthLanding";
import { WHATSAPP_LINK } from "@/lib/config/contact";
import "./globals.css";

/**
 * Display/body font. Loaded via next/font/google; the CSS font stack in
 * globals.css falls back to system fonts if the webfont cannot be fetched.
 */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

/** Telemetry font for prices, timers and KPIs (tabular-nums). */
const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["500", "700"],
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "KZ MOTORS — Buy, Sell & Upgrade Cars in Bangladesh | Dhaka",
  description:
    "KZ MOTORS is Dhaka's car marketplace: buy genuine reconditioned cars, browse 140 Uttara showrooms, follow live auctions, and order genuine Japanese reconditioned car parts — all with honest papers and WhatsApp support.",
  keywords: [
    "KZ MOTORS",
    "buy cars Bangladesh",
    "reconditioned cars Dhaka",
    "Uttara car showrooms",
    "car marketplace Bangladesh",
    "Toyota Succeed",
    "Toyota Probox",
    "live car auctions Bangladesh",
    "reconditioned car parts Bangladesh",
    "Japanese car parts Dhaka",
    "Dholaikhal parts",
  ],
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "KZ MOTORS — Buy, Sell & Upgrade Cars in Bangladesh | Dhaka",
    description:
      "Dhaka's car marketplace: genuine reconditioned cars, 140 Uttara showrooms, live auctions, and genuine Japanese car parts — with honest papers and WhatsApp support.",
    siteName: "KZ MOTORS",
    locale: "en_BD",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "KZ MOTORS — Drive Better, Go Further. Dhaka's car marketplace.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "KZ MOTORS — Buy, Sell & Upgrade Cars in Bangladesh | Dhaka",
    description:
      "Dhaka's car marketplace: genuine reconditioned cars, 140 Uttara showrooms, live auctions, and genuine Japanese car parts.",
    images: ["/opengraph-image.png"],
  },
};

/**
 * Runs before React hydrates: applies the theme so the page never flashes
 * the wrong theme on first paint. Garage HUD dark is the default; only an
 * explicit saved 'light' preference opts out.
 */
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('km-theme');if(t!=='light'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [parts, vehicles, auctions] = await Promise.all([
    getPartsAsync(),
    getVehiclesAsync(),
    getAuctionsAsync(),
  ]);
  const liveAuctions = auctions.filter(
    (a) => a.status === "live" || a.status === "ending_soon",
  );
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetBrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "AutoPartsStore",
              name: "Kazi Motors",
              description:
                "Genuine Japanese reconditioned car parts specialist in Dhaka, Bangladesh. Prices confirmed on enquiry.",
              areaServed: "Dhaka, Bangladesh",
              currenciesAccepted: "BDT",
              paymentAccepted: "Cash",
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "KZ MOTORS",
              url: SITE_URL,
              description:
                "Car marketplace in Dhaka, Bangladesh — genuine reconditioned cars, Uttara showrooms, live auctions, and genuine Japanese car parts.",
              address: {
                "@type": "PostalAddress",
                addressLocality: "Dhaka",
                addressCountry: "BD",
              },
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer service",
                url: WHATSAPP_LINK,
                areaServed: "BD",
                availableLanguage: ["en", "bn"],
              },
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "KZ MOTORS",
              url: SITE_URL,
              inLanguage: ["en", "bn"],
              potentialAction: {
                "@type": "SearchAction",
                target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/cars?q={search_term_string}` },
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
      </head>
      <body>
        <AuthLanding />
        <SiteShell parts={parts} vehicles={vehicles} liveAuctions={liveAuctions}>{children}</SiteShell>
      </body>
    </html>
  );
}
