---
name: kz-motors-design-system
description: Enforces the official KZ MOTORS Bangladesh automotive marketplace design system—fusing KZ Motors' obsidian/crimson tachometer branding with a dark-first Cars & Bids "Garage HUD" auction flow and a multi-showroom dealership storefront ecosystem. Load and follow this skill whenever designing, building, or refactoring any KZ MOTORS page, card, filter bar, showroom storefront, auction view, or admin dashboard UI.
---

# KZ MOTORS — Design System & UI Architecture Skill

## 1. Visual Philosophy: Dark-First "Garage HUD"
KZ MOTORS combines editorial automotive clarity with mechanical precision. Photography, pricing, countdown timers, and showroom trust signals carry 100% of the visual weight—zero decorative clutter, zero generic AI gradients, zero fake counters.

- **Default Theme:** Garage HUD Dark Mode (derived directly from the KZ MOTORS circular tachometer badge and obsidian/crimson showroom banner).
- **Secondary Theme:** Token-mapped Editorial Light Mode toggle for daytime browsing.
- **Telemetry Rule:** Apply `font-variant-numeric: tabular-nums` (`tabular-nums`) to every countdown timer, BDT price, bid increment, mileage figure, and KPI stat so live updates never shift layout width.
- **Corner Geometry:** Crisp mechanical radii—`6px–8px` for cards/inputs, `4px` for status/spec pills and photo HUD overlays, `9999px` strictly for the primary nav CTA (`Sell Your Car`) and circular showroom logos.

### Core CSS Design Tokens
| Token | Garage HUD Dark (Default) | Editorial Light | Usage |
|---|---|---|---|
| `--bg-canvas` | `#0B0D10` | `#FFFFFF` | Primary viewport canvas |
| `--bg-surface` | `#13161B` | `#F4F5F7` | Cards, filter bars, search input, panels |
| `--bg-elevated` | `#1C2028` | `#FFFFFF` | Sticky bars, dropdowns, modals, hover states |
| `--border-subtle` | `#262B35` | `#E5E7EB` | 1px hairline structural dividers |
| `--brand-crimson` | `#E61E2A` | `#D91622` | Primary CTAs (`Sell Your Car`, `Place Bid`), RPM accents, available-count highlights |
| `--brand-crimson-hover` | `#FF2E3B` | `#B9121C` | Primary CTA hover |
| `--status-live` | `#10B981` | `#059669` | `AVAILABLE` pills, Verified Showroom checkmarks, live pulse dots, WhatsApp buttons |
| `--status-urgent` | `#F59E0B` | `#D97706` | `< 15m` Closing Bell countdowns, `ENDING SOON`, reserve alerts |
| `--badge-no-reserve` | `#2563EB` | `#1D4ED8` | Inline `NO RESERVE` auction pill |
| `--badge-spec-cc` | `#EA580C` | `#C2410C` | High-legibility Engine CC pill (`2000 CC`, `1500 CC`) |
| `--text-primary` | `#F8FAFC` | `#111827` | Vehicle Year/Make/Model, BDT prices, headings |
| `--text-secondary` | `#9CA3AF` | `#4B5563` | 2-line spec highlights, metadata |
| `--text-muted` | `#6B7280` | `#6B7280` | Location (`Uttara, Dhaka`), timestamps |
| `--hud-overlay` | `rgba(11, 13, 16, 0.85)` | `rgba(17, 24, 39, 0.88)` | Bottom-left photo HUD pill (`backdrop-blur-md`) |

---

## 2. Typography & Bangladesh Formatting Standards
- **Headings / Display:** `Plus Jakarta Sans` or `Inter` (`700`, letter-spacing `-0.02em`).
- **UI Body / Spec Summaries:** `Inter` (`13px–14px`, crisp hierarchy).
- **Live Timers / Bid Amounts / Telemetry:** `JetBrains Mono` or `Inter` with `tabular-nums`.
- **Mandatory BDT Formatter:** Format all Taka amounts with South Asian grouping (`৳ 45,00,000`, `৳ 1,25,50,000`), never Western comma grouping (`৳ 4,500,000`).
- **Timezone Display:** Store all timestamps in UTC; display local auction start/end times in `Asia/Dhaka` (`BST`).

---

## 3. Page & Component Blueprints

### A. Sticky Top Navigation (`64px–72px`)
- `bg-canvas/95 backdrop-blur-md border-b border-subtle`.
- **Left:** KZ MOTORS circular tachometer badge + bold wordmark (`KZ` white/crimson + `MOTORS`), primary links (`Explore Cars`, `Live Auctions`, `Showrooms`, `Contact`), and a high-contrast crimson pill button (`Sell Your Car`).
- **Center-Right:** Wide search input with localized placeholder (`Search Toyota Premio, Land Cruiser, BMW, Uttara...`).
- **Far Right:** Dark/Light toggle, Notifications bell, Watchlist star, Login/Register or User Avatar menu.

### B. Pinned Live "Closing Bell" Ticker Strip
- Conditionally renders directly beneath the navbar whenever active auctions have **under 15 minutes remaining**.
- Displays a pulsing amber/crimson live dot, short vehicle title, live server-synced countdown (`08:42`), current highest bid in BDT, and a 1-click `Bid / Watch` action.

### C. Homepage Hero Banner
- Anchored by the official KZ MOTORS dealership banner imagery with a dark vignette scrim for text legibility (`BUY • SELL • UPGRADE` eyebrow, `DRIVE BETTER • GO FURTHER` headline, concise Bangladesh marketplace subcopy).
- Embedded horizontal **Quick Vehicle Finder Bar** (Brand, Model, Price Range in BDT, Body Type, Search button) + direct WhatsApp support trigger.

### D. Inline Faceted Filter Strip (No Left Sidebar on Feeds)
- Single horizontal utility strip directly above auction and vehicle grids:
  - **Left:** Compact dropdown selectors (`Years`, `Transmission`, `Body Style`, `Fuel / Hybrid`, `Condition: Reconditioned / Used`, `Area / City`).
  - **Right:** Underline-tabbed sort controls (`Ending soon` active default on Live Auctions, `Trending`, `Newly listed`, `No reserve`, `Lowest mileage`, `Price: Low–High`).
- **Mobile Density Rule (< 768px):** Collapses into a smooth horizontal scrollable filter chip carousel paired with an `All Filters` bottom sheet.

### E. The "2-Second Scan" Vehicle & Live Auction Card
Responsive grid: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5`.
1. **3:2 Edge-to-Edge Media Frame (`rounded-md overflow-hidden relative`):**
   - High-resolution vehicle photo (`object-cover`).
   - **Swipeable Feed Mini-Carousel:** Touch-swipeable on mobile and subtle prev/next arrows + progress dots on desktop hover so buyers inspect 4–5 photos without leaving the feed.
   - **Top-Left Status Pill:** `AVAILABLE` (emerald), `LIVE` (crimson + pulse dot), `ENDING SOON` (amber), or `SOLD` (slate).
   - **Top-Right Controls:** `FEATURED` crisp pill (when featured) + hover-revealed `Compare` checkbox.
   - **Bottom-Left Dark Translucent HUD Pill (`--hud-overlay`):**
     - *Live Auction Card:* `[Clock Icon] 05:05:41  |  Bid ৳ 42,50,000`
     - *Standard Marketplace Card:* `৳ 38,50,000  |  2000 CC · Octane`
2. **Title Row:** Bold single-line `Year Make Model Variant` on left + interactive Watchlist Star toggle on right.
3. **Inline Badges & 2-Line Spec Summary:**
   - Crisp inline pills where applicable (`NO RESERVE` blue, `RECONDITIONED`, `OCTANE` / `HYBRID`, `2000 CC` orange) followed by clean comma-separated specs (`42,000 km · Automatic · Sunroof · Push Start`).
4. **Footer Line:** Muted location + verified showroom link (`Uttara, Dhaka · Uttara Aras Car Showroom ✓`).

### F. Interactive Spec Diffing / Compare Drawer
- Selecting `Compare` on 2–3 cards reveals a compact floating bottom tray (`Compare 2/3 Vehicles`).
- Expanding opens a clean side-by-side matrix comparing: Asking/Bid Price (BDT), Model/Reg Year, Mileage, Engine CC, Fuel & Transmission, Auction/Reserve Status, Showroom Verification, and Known Flaws count.

### G. Showroom Directory (`/showrooms`) & Individual Storefront (`/showrooms/[slug]`)
Elevated into the KZ MOTORS dark-first visual system:
- **Directory Hero (`/showrooms`):** Full-width dark automotive dealership banner with bold title (`Verified Partner Showrooms`), area/city filter chips (`Uttara`, `Baridhara`, `Gulshan`, `Mirpur`, `Banani`, `Chattogram`), search input, and `Partner Your Showroom` CTA.
- **Showroom Directory Card:**
  - Top 16:10 showroom fleet/lot photo with a circular showroom logo avatar badge anchored bottom-right.
  - Dark obsidian info block below: **Showroom Name** + emerald Verified Checkmark, **crimson live inventory badge** (`15 Cars Available` · `2 Live Auctions`), and exact Bangladesh street address (`Road-20, Plot-88, Uttara, Dhaka`).
- **Individual Showroom Storefront (`/showrooms/[slug]`):**
  - **Split 12-Column Hero:**
    - *Left (8 cols):* Full-bleed showroom fleet showcase banner/gallery.
    - *Right (4 cols):* Dark telemetry info panel with centered **Circular Showroom Logo**, **Showroom Name + Verified Badge**, full street address, business hours, direct Phone, prominent **WhatsApp Inquiry Button** (pointing to official KZ MOTORS WhatsApp with showroom context), and **Embedded Interactive Map** with `Open in Maps` link.
  - **Tabbed Live Inventory Below Hero:** `Available Cars`, `Live Auctions`, and `Recently Sold`, powered by the inline filter strip and 2-second scan cards displaying `AVAILABLE`, Fuel (`OCTANE` / `HYBRID`), and Engine CC (`2000 CC`) pills.

### H. Vehicle & Auction Detail Page (`/cars/[slug]`)
- **Categorized Photo Gallery:** 1 large hero + mosaic grid with tabs (`All`, `Exterior`, `Interior`, `Engine / Mechanical`, `Auction Sheet / Papers`).
- **Sticky Bidding & Action Bar:** Pins to viewport top on scroll—displays current highest bid or asking price in BDT, server-synced countdown timer, bid count, `Place Bid` (crimson) or `WhatsApp Inquiry` (emerald) button, Watchlist star, and Share button.
- **Radical Transparency Trust Blocks:**
  - Clean 2-column Specs Matrix (Brand, Model, Variant, Mfg Year, Reg Year, Mileage, Engine CC, Fuel, Transmission, Body Style, Color, Condition, Auction Grade, Papers/Tax Token status, Location).
  - Structured editorial sections: **Highlights**, **Equipment & Modifications**, **Known Flaws**, and **Ownership / Service History**.
- **Unified Live Activity Stream:** Real-time chronological feed combining verified bids and community Q&A comments.

### I. Enterprise Admin (`/admin`) & Showroom Portal (`/dashboard/showroom`)
- High-density operational workspace: collapsible dark navigation rail, real-time KPI cards (`tabular-nums`), server-paginated/searchable data tables, slide-over moderation drawers (approve/reject showrooms, vehicles, and auction requests in 1 click), live auction monitor with rule configuration, Google Sheet Sync console, and confirmation modals for all destructive actions.

## 4. Strict Anti-Patterns (Never Do)
- Never use fake numbers, invented vehicles, or hardcoded mock timers.
- Never place a floating WhatsApp button over mobile bottom navigation, sticky bid bars, or card CTAs.
- Never hide core filters behind heavy multi-page forms or cluttered 2005-style left sidebars on the main car/auction feeds.
- Never ship unstyled tables, raw JSON dumps, or broken/dead buttons anywhere in the app.
