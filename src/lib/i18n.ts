/**
 * English / Bangla strings for the whole shop.
 * `Lang` is the only place language lives; every component reads through
 * the `useLanguage` hook in AppContext.
 */

export type Lang = "en" | "bn";

export interface Strings {
  brandName: string;
  brandTag: string;
  brandLocation: string;
  navParts: string;
  navHow: string;
  navFinder: string;
  navWhy: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchClear: string;
  cartButton: string;
  langLabel: string;
  themeLight: string;
  themeDark: string;
  heroKicker: string;
  heroTitle: string;
  heroTitleAccent: string;
  heroSub: string;
  heroSearchPlaceholder: string;
  heroSearchButton: string;
  heroModelsLabel: string;
  heroCtaParts: string;
  heroCtaFinder: string;
  chipJapan: string;
  chipModels: string;
  chipPrice: string;
  chipDholaikhal: string;
  howTitle: string;
  howSub: string;
  step1Title: string;
  step1Text: string;
  step2Title: string;
  step2Text: string;
  step3Title: string;
  step3Text: string;
  howNote: string;
  catalogTitle: string;
  catalogSub: string;
  allCategories: string;
  allModels: string;
  filterByCategory: string;
  filterByModel: string;
  resetFilters: string;
  sortLabel: string;
  sortFeatured: string;
  sortName: string;
  sortCategory: string;
  resultsCount: (n: number) => string;
  fitsLabel: string;
  conditionLabel: string;
  priceOnRequest: string;
  addToList: string;
  inList: string;
  emptyTitle: string;
  emptyText: string;
  finderKicker: string;
  finderTitle: string;
  finderText: string;
  finderWhereTitle: string;
  finderWhereText: string;
  finderChassisLabel: string;
  finderChassisPlaceholder: string;
  finderModelLabel: string;
  finderPartLabel: string;
  finderPartPlaceholder: string;
  finderOtherModel: string;
  finderButton: string;
  finderSaved: string;
  finderNeedChassis: string;
  finderNeedPart: string;
  dholaikhalKicker: string;
  dholaikhalTitle: string;
  dholaikhalText: string;
  dholaikhalStat1: string;
  dholaikhalStat2: string;
  dholaikhalStat3: string;
  whyTitle: string;
  whySub: string;
  why1Title: string;
  why1Text: string;
  why2Title: string;
  why2Text: string;
  why3Title: string;
  why3Text: string;
  why4Title: string;
  why4Text: string;
  cartTitle: string;
  cartNote: string;
  cartEmptyTitle: string;
  cartEmptyText: string;
  cartClear: string;
  cartClose: string;
  cartQtyDecrease: string;
  cartQtyIncrease: string;
  cartRemove: string;
  cartRequest: string;
  cartRequestDetail: (chassis: string, model: string, part: string) => string;
  cartComingSoon: string;
  cartSendWhatsApp: string;
  toastAdded: string;
  toastRemoved: string;
  toastCleared: string;
  toastRequestSaved: string;
  footerTag: string;
  footerHonest: string;
  footerMade: string;
  footerCatalogue: string;
  footerHelp: string;
  /* Marketplace shell + homepage (EN/BN). Cars, showrooms, auctions,
     admin and dashboard pages are English-first for now (see handover). */
  mpNavHome: string;
  mpNavCars: string;
  mpNavAuctions: string;
  mpNavShowrooms: string;
  mpNavParts: string;
  mpNavContact: string;
  mpSellYourCar: string;
  mpEnquiry: string;
  mpSearchPlaceholder: string;
  mpSearchLabel: string;
  mpHeroEyebrow: string;
  mpHeroTitleA: string;
  mpHeroTitleB: string;
  mpHeroSub: (showrooms: number) => string;
  mpWhatsappSupport: string;
  mpBrowseAllCars: string;
  mpCarsListed: string;
  mpShowrooms: string;
  mpLiveAuctions: string;
  mpLiveTitle: string;
  mpLiveCopy: string;
  mpNoAuctions: string;
  mpNoAuctionsCopy: string;
  mpBrowseCars: string;
  mpAskAuctions: string;
  mpLiveRunning: (n: number) => string;
  mpViewLive: string;
  mpTrendingTitle: string;
  mpTrendingCopy: string;
  mpViewAllCars: string;
  mpShowroomsTitle: string;
  mpShowroomsCopy: (n: number) => string;
  mpViewAllShowrooms: (n: number) => string;
  mpBrandsTitle: string;
  mpCategoriesTitle: string;
  mpBrandsNote: (n: number) => string;
  mpCategoriesNote: (n: number) => string;
  mpRecentTitle: string;
  mpRecentCopy: string;
  mpWhyTitle: string;
  mpWhy1Title: string;
  mpWhy1Copy: (n: number) => string;
  mpWhy2Title: string;
  mpWhy2Copy: string;
  mpWhy3Title: string;
  mpWhy3Copy: (n: number) => string;
  mpWhy4Title: string;
  mpWhy4Copy: string;
  mpFaqTitle: string;
  mpFaq1q: string;
  mpFaq1a: string;
  mpFaq2q: string;
  mpFaq2a: string;
  mpFaq3q: string;
  mpFaq3a: string;
  mpFaq4q: string;
  mpFaq4a: (n: number) => string;
  mpFaq5q: string;
  mpFaq5a: (n: number) => string;
  mpFaq6q: string;
  mpFaq6a: string;
  mpContactTitle: string;
  mpContactCopy: string;
  mpChatWhatsapp: string;
  mpFinderBrand: string;
  mpFinderModel: string;
  mpFinderPrice: string;
  mpFinderBody: string;
  mpFinderSearch: string;
  mpFinderAllBrands: string;
  mpFinderAllModels: string;
  mpFinderAllBodies: string;
  mpFinderAnyPrice: string;
  mpFinderUnder: string;
  mpFinderAbove: string;
}

export const STRINGS: Record<Lang, Strings> = {
  en: {
    brandName: "Kazi Motors",
    brandTag: "Japanese reconditioned car parts · Dhaka, Bangladesh",
    brandLocation: "Dhaka, Bangladesh",
    navParts: "Parts catalogue",
    navHow: "How to order",
    navFinder: "Chassis finder",
    navWhy: "Why us",
    searchLabel: "Search parts",
    searchPlaceholder: "Search parts, e.g. AC compressor, alternator…",
    searchClear: "Clear search",
    cartButton: "Enquiry list",
    langLabel: "Language",
    themeLight: "Switch to light mode",
    themeDark: "Switch to dark mode",

    heroKicker: "Japanese Reconditioned Parts Specialist · Dhaka, Bangladesh",
    heroTitle: "Genuine Japanese reconditioned parts,",
    heroTitleAccent: "matched to your car.",
    heroSub:
      "Used genuine parts sourced from Japan via Dholaikhal for Axio, Premio, Allion, Corolla, Noah, and Hiace. Build your enquiry list or match by chassis number — every price is confirmed on enquiry.",
    heroSearchPlaceholder: "Search by part name, category, or Toyota model…",
    heroSearchButton: "Search catalogue",
    heroModelsLabel: "Browse by model:",
    heroCtaParts: "Browse all 32 parts",
    heroCtaFinder: "Match by chassis number",
    chipJapan: "Genuine reconditioned parts",
    chipModels: "Matched by model or chassis number",
    chipPrice: "Price confirmed on enquiry",
    chipDholaikhal: "Sourced via Dholaikhal",

    howTitle: "How to order — in 3 clear steps",
    howSub: "No online checkout or fixed estimates. Build your enquiry list and send it on WhatsApp — we confirm price and fitment there.",
    step1Title: "Find your part",
    step1Text:
      "Search by part name or filter by Toyota model — Axio, Premio, Allion, Corolla, Noah, or Hiace.",
    step2Title: "Build your enquiry list",
    step2Text:
      "Add the parts you need, or submit a chassis-number request. Everything stays saved in this browser.",
    step3Title: "Price & fitment confirmed",
    step3Text:
      "Send your list on WhatsApp and we will confirm exact fitment and price for each part.",
    howNote:
      "Tip: your chassis number is the surest way to match the exact part revision for your car — use the chassis finder below.",

    catalogTitle: "Parts catalogue",
    catalogSub:
      "All 32 genuine Japanese reconditioned parts across 11 categories. Every price is confirmed on enquiry — never guessed or inflated.",
    allCategories: "All categories",
    allModels: "All models",
    filterByCategory: "Category",
    filterByModel: "Toyota model",
    resetFilters: "Reset filters",
    sortLabel: "Sort",
    sortFeatured: "Featured",
    sortName: "Name A–Z",
    sortCategory: "Category",
    resultsCount: (n: number) => `${n} part${n === 1 ? "" : "s"} shown`,
    fitsLabel: "Fits",
    conditionLabel: "Reconditioned · Japan",
    priceOnRequest: "Price on request",
    addToList: "Add to list",
    inList: "In list",
    emptyTitle: "No parts match that filter.",
    emptyText:
      "Try a different keyword or reset the filters — or use the chassis finder below to request the exact part you need.",

    finderKicker: "Precision Fitment",
    finderTitle: "Find a part by chassis number",
    finderText:
      "Parts in Bangladesh are matched by model or chassis number, not by year alone. Enter your chassis number and the part you need — your request is saved straight to your enquiry list.",
    finderWhereTitle: "Where to find your chassis number",
    finderWhereText:
      "Check the metal build plate on the driver-side door jamb, the engine bay firewall, or your vehicle registration card (e.g. NZE161-0123456).",
    finderChassisLabel: "Chassis number",
    finderChassisPlaceholder: "e.g. NZE161-0123456",
    finderModelLabel: "Car model",
    finderPartLabel: "Which part do you need?",
    finderPartPlaceholder: "e.g. AC compressor, ABS module",
    finderOtherModel: "Other / not listed",
    finderButton: "Save to enquiry list",
    finderSaved: "Saved to your enquiry list.",
    finderNeedChassis: "Please enter your chassis number first.",
    finderNeedPart: "Please tell us which part you need.",

    dholaikhalKicker: "Our Supply Chain",
    dholaikhalTitle: "Sourced the Dholaikhal way",
    dholaikhalText:
      "Dholaikhal in Old Dhaka has been Bangladesh's home for reconditioned motor parts since the 1960s — thousands of specialist shops, and genuine parts that are no longer made new. Our parts come from the same Japan-sourced supply the Dhaka trade has relied on for decades: auction vehicles, dismantled Japanese cars, and trusted importers, checked before they are sold on.",
    dholaikhalStat1: "4,000–5,000 specialist shops in Dholaikhal",
    dholaikhalStat2: "Active trade since the 1960s",
    dholaikhalStat3: "Genuine parts no longer made new",

    whyTitle: "Why workshops and owners choose Kazi Motors",
    whySub: "Straightforward parts trading built on honest fitment and transparent pricing.",
    why1Title: "Genuine Japan-sourced parts",
    why1Text:
      "Reconditioned original parts sourced from Japan — the same supply Dhaka's Dholaikhal trade has relied on for decades.",
    why2Title: "Matched to your car",
    why2Text:
      "Tell us your model or your chassis number and we verify the exact fitment before you pay anything.",
    why3Title: "Honest pricing",
    why3Text:
      "Every price is confirmed on enquiry. We never list a price we cannot honour, and we would rather tell you a part does not fit than sell it to you.",
    why4Title: "Dhaka delivery",
    why4Text:
      "Delivery inside Dhaka is arranged once your order is confirmed on WhatsApp.",

    cartTitle: "Your enquiry list",
    cartNote:
      "Prices are confirmed on enquiry — this list is saved on your device, not a checkout. Send it on WhatsApp and we confirm each price.",
    cartEmptyTitle: "Your enquiry list is empty.",
    cartEmptyText:
      "Add parts from the catalogue or save a chassis request, then send the list on WhatsApp.",
    cartClear: "Clear list",
    cartClose: "Close",
    cartQtyDecrease: "Decrease quantity",
    cartQtyIncrease: "Increase quantity",
    cartRemove: "Remove from list",
    cartRequest: "Chassis request",
    cartRequestDetail: (chassis: string, model: string, part: string) =>
      `Chassis ${chassis} · ${model} · ${part}`,
    cartComingSoon: "No online checkout — send this list on WhatsApp and we confirm price and fitment.",
    cartSendWhatsApp: "Send enquiry on WhatsApp",

    toastAdded: "Added to your enquiry list",
    toastRemoved: "Removed from your list",
    toastCleared: "Enquiry list cleared",
    toastRequestSaved: "Chassis request saved to your enquiry list",

    footerTag: "Japanese reconditioned car parts · Dhaka, Bangladesh.",
    mpNavHome: "Home",
    mpNavCars: "Explore Cars",
    mpNavAuctions: "Live Auctions",
    mpNavShowrooms: "Showrooms",
    mpNavParts: "Parts",
    mpNavContact: "Contact",
    mpSellYourCar: "Sell Your Car",
    mpEnquiry: "Enquiry",
    mpSearchPlaceholder: "Search Toyota Succeed, Probox, Uttara...",
    mpSearchLabel: "Search cars, showrooms and places",
    mpHeroEyebrow: "Buy • Sell • Upgrade",
    mpHeroTitleA: "DRIVE BETTER",
    mpHeroTitleB: "GO FURTHER",
    mpHeroSub: (showrooms: number) =>
      `Dhaka's car marketplace — genuine reconditioned cars in Uttara, ${showrooms} showrooms to browse, and genuine Japanese parts. Every listing states its papers; every enquiry gets a human reply on WhatsApp.`,
    mpWhatsappSupport: "WhatsApp support",
    mpBrowseAllCars: "Browse all cars",
    mpCarsListed: "Cars listed",
    mpShowrooms: "Showrooms",
    mpLiveAuctions: "Live auctions",
    mpLiveTitle: "Live Auctions",
    mpLiveCopy:
      "Real-time bidding on verified cars. Auctions open soon — nothing is running yet, and we will not show a fake timer or a made-up bid.",
    mpNoAuctions: "No live auctions yet",
    mpNoAuctionsCopy:
      "The auction floor is being set up. Until the first auction opens, browse the cars for sale now — or message us on WhatsApp and we'll let you know when bidding starts.",
    mpBrowseCars: "Browse cars",
    mpAskAuctions: "Ask about auctions on WhatsApp",
    mpLiveRunning: (n: number) => `${n} live auction${n === 1 ? "" : "s"} running`,
    mpViewLive: "View live auctions",
    mpTrendingTitle: "Trending Cars",
    mpTrendingCopy: "The newest cars on KZ MOTORS right now, most recently listed first.",
    mpViewAllCars: "View all cars →",
    mpShowroomsTitle: "Showrooms in Uttara",
    mpShowroomsCopy: (n: number) =>
      `A first look at the Uttara showroom directory — ${n} showrooms listed, starting with these six. Shown in directory order; this is not a curated or paid ranking.`,
    mpViewAllShowrooms: (n: number) => `View all ${n} showrooms →`,
    mpBrandsTitle: "Browse by Brand",
    mpCategoriesTitle: "Browse by Category",
    mpBrandsNote: (n: number) =>
      `${n} brand${n === 1 ? "" : "s"} listed so far — more makes join as new cars arrive.`,
    mpCategoriesNote: (n: number) =>
      `${n} body type${n === 1 ? "" : "s"} listed so far.`,
    mpRecentTitle: "Recently Listed",
    mpRecentCopy: "The newest cars on the marketplace, most recently listed first.",
    mpWhyTitle: "Why Choose KZ MOTORS",
    mpWhy1Title: "Genuine parts",
    mpWhy1Copy: (n: number) =>
      `${n} genuine Japanese reconditioned parts, matched to your car by model or chassis number — engines, gearboxes, brakes, suspension and more.`,
    mpWhy2Title: "Honest papers",
    mpWhy2Copy:
      "Every listing states its fitness and tax token status. Expired papers are flagged on the listing before any deal — never hidden, never glossed over.",
    mpWhy3Title: "Uttara showrooms",
    mpWhy3Copy: (n: number) =>
      `A directory of ${n} real Uttara showrooms with sector, type, rating and opening hours, so you can find a dealer near you — message us on WhatsApp and we will help you reach them.`,
    mpWhy4Title: "WhatsApp support",
    mpWhy4Copy:
      "Every car, part and showroom enquiry goes straight to WhatsApp. Prices are confirmed on enquiry by a real person — no checkout pressure, no bots.",
    mpFaqTitle: "Frequently Asked Questions",
    mpFaq1q: "How do I buy a car from KZ MOTORS?",
    mpFaq1a:
      "Browse the cars on this page, open a listing, and tap WhatsApp Inquiry. We confirm the car's papers, arrange a viewing in Uttara Sector 15, Dhaka, and handle the deal directly — no online checkout, no hidden steps.",
    mpFaq2q: "Do you check the car's papers before a sale?",
    mpFaq2a:
      "Yes. Every listing states its papers status — fitness and tax token dates. Anything expired is flagged on the listing itself before any deal, never hidden. For example, the Toyota Succeed's tax token expired 1 Jun 2026 and is listed as needing renewal before sale.",
    mpFaq3q: "How do I enquire about a car or a part?",
    mpFaq3a:
      "Every listing has a WhatsApp Inquiry button, or message us directly on WhatsApp at +880 1625-222458. Tell us the car or part you need and we confirm price and fitment with you.",
    mpFaq4q: "Can I order car parts from KZ MOTORS?",
    mpFaq4a: (n: number) =>
      `Yes. The Parts catalogue lists ${n} genuine Japanese reconditioned parts for Toyota models such as Axio, Premio, Allion, Corolla, Noah and Hiace. Add parts to your enquiry list and confirm price and fitment on WhatsApp — prices are confirmed on enquiry, there is no online checkout.`,
    mpFaq5q: "Can I visit a showroom?",
    mpFaq5a: (n: number) =>
      `The showroom directory lists ${n} Uttara showrooms with their sector, type, rating and opening hours. We do not publish showroom phone numbers or street addresses — message KZ MOTORS on WhatsApp and we will help you reach the showroom.`,
    mpFaq6q: "Do you run live auctions yet?",
    mpFaq6a:
      "Not yet — the auction floor is being set up and no live auctions are running. Browse the cars for sale now, or message us on WhatsApp and we will let you know when auctions open.",
    mpContactTitle: "Talk to us on WhatsApp",
    mpContactCopy:
      "Questions about a car, a part, a showroom, or selling your own car? Message us — a real person replies, and prices are confirmed on enquiry.",
    mpChatWhatsapp: "Chat on WhatsApp",
    mpFinderBrand: "Brand",
    mpFinderModel: "Model",
    mpFinderPrice: "Price Range (BDT)",
    mpFinderBody: "Body Type",
    mpFinderSearch: "Search",
    mpFinderAllBrands: "All brands",
    mpFinderAllModels: "All models",
    mpFinderAllBodies: "All body types",
    mpFinderAnyPrice: "Any price",
    mpFinderUnder: "Under",
    mpFinderAbove: "and above",
    footerHonest:
      "Honest note: all parts are reconditioned and sourced from Japan. Every price is confirmed on enquiry before you order — we never list a price we cannot honour. Availability is confirmed on enquiry.",
    footerMade: "Dhaka, Bangladesh",
    footerCatalogue: "Catalogue",
    footerHelp: "Information",
  },
  bn: {
    brandName: "কাজী মোটরস",
    brandTag: "জাপানি রিকন্ডিশন্ড গাড়ির পার্টস · ঢাকা, বাংলাদেশ",
    brandLocation: "ঢাকা, বাংলাদেশ",
    navParts: "পার্টস ক্যাটালগ",
    navHow: "অর্ডার করার নিয়ম",
    navFinder: "চেসিস ফাইন্ডার",
    navWhy: "কেন আমরা",
    searchLabel: "পার্টস খুঁজুন",
    searchPlaceholder: "পার্টস খুঁজুন, যেমন এসি কম্প্রেসর, অল্টারনেটর…",
    searchClear: "খোঁজ মুছুন",
    cartButton: "অনুসন্ধান তালিকা",
    langLabel: "ভাষা",
    themeLight: "আলো মোডে যান",
    themeDark: "অন্ধকার মোডে যান",

    heroKicker: "জাপানি রিকন্ডিশন্ড পার্টস বিশেষজ্ঞ · ঢাকা, বাংলাদেশ",
    heroTitle: "আসল জাপানি রিকন্ডিশন্ড পার্টস,",
    heroTitleAccent: "আপনার গাড়ির সাথে মিলিয়ে।",
    heroSub:
      "অ্যাক্সিও, প্রিমিও, অ্যালিয়ন, করোলা, নোয়া ও হাইএস-এর জন্য ধোলাইখালের মাধ্যমে জাপান থেকে আনা আসল ব্যবহৃত পার্টস। অনুসন্ধান তালিকা তৈরি করুন বা চেসিস নম্বর দিন — প্রতিটি দাম অনুসন্ধানে নিশ্চিত করা হয়।",
    heroSearchPlaceholder: "পার্টসের নাম, ক্যাটাগরি বা টয়োটা মডেল লিখুন…",
    heroSearchButton: "ক্যাটালগে খুঁজুন",
    heroModelsLabel: "মডেল অনুযায়ী দেখুন:",
    heroCtaParts: "সব ৩২টি পার্টস দেখুন",
    heroCtaFinder: "চেসিস নম্বর দিয়ে খুঁজুন",
    chipJapan: "আসল রিকন্ডিশন্ড পার্টস",
    chipModels: "মডেল বা চেসিস নম্বর দিয়ে মেলানো",
    chipPrice: "দাম অনুসন্ধানে নিশ্চিত করা হয়",
    chipDholaikhal: "ধোলাইখালের মাধ্যমে সংগৃহীত",

    howTitle: "অর্ডার করবেন যেভাবে — ৩টি সহজ ধাপ",
    howSub: "কোনো জটিল অনলাইন চেকআউট নয়। অনুসন্ধান তালিকা তৈরি করে WhatsApp-এ পাঠান — আমরা সেখানে দাম ও ফিটমেন্ট জানিয়ে দেব।",
    step1Title: "সঠিক পার্টস খুঁজুন",
    step1Text:
      "পার্টসের নাম দিয়ে খুঁজুন, অথবা আপনার টয়োটা মডেল দিয়ে ফিল্টার করুন — অ্যাক্সিও, প্রিমিও, অ্যালিয়ন, করোলা, নোয়া বা হাইএস।",
    step2Title: "অনুসন্ধান তালিকা তৈরি করুন",
    step2Text:
      "প্রয়োজনীয় পার্টস তালিকায় যোগ করুন, অথবা চেসিস নম্বর দিয়ে অনুরোধ সংরক্ষণ করুন। সবকিছু এই ব্রাউজারে সেভ থাকে।",
    step3Title: "দাম ও ফিটমেন্ট নিশ্চিত করা হয়",
    step3Text:
      "আপনার তালিকা WhatsApp-এ পাঠান, আমরা প্রতিটি পার্টসের সঠিক ফিটমেন্ট ও দাম জানিয়ে দেব।",
    howNote:
      "টিপস: আপনার গাড়ির সঠিক পার্টস মেলানোর সবচেয়ে নির্ভরযোগ্য উপায় হলো চেসিস নম্বর — নিচে চেসিস ফাইন্ডার ব্যবহার করুন।",

    catalogTitle: "পার্টস ক্যাটালগ",
    catalogSub:
      "১১টি ক্যাটাগরিতে ৩২টি আসল জাপানি রিকন্ডিশন্ড পার্টস। ঢাকার ব্যবসার নিয়ম অনুযায়ী প্রতিটি দাম অনুসন্ধানে নিশ্চিত করা হয়।",
    allCategories: "সব ক্যাটাগরি",
    allModels: "সব মডেল",
    filterByCategory: "ক্যাটাগরি",
    filterByModel: "টয়োটা মডেল",
    resetFilters: "ফিল্টার মুছুন",
    sortLabel: "সাজান",
    sortFeatured: "সেরা",
    sortName: "নাম A–Z",
    sortCategory: "ক্যাটাগরি",
    resultsCount: (n: number) => `${n}টি পার্টস দেখানো হচ্ছে`,
    fitsLabel: "মানানসই",
    conditionLabel: "রিকন্ডিশন্ড · জাপান",
    priceOnRequest: "দাম জানতে অনুসন্ধান করুন",
    addToList: "তালিকায় যোগ করুন",
    inList: "তালিকায় আছে",
    emptyTitle: "এই ফিল্টারে কোনো পার্টস মেলেনি।",
    emptyText:
      "অন্য শব্দ দিয়ে চেষ্টা করুন বা ফিল্টার মুছে ফেলুন — অথবা নিচে চেসিস ফাইন্ডার ব্যবহার করে আপনার প্রয়োজনীয় পার্টস জানান।",

    finderKicker: "সঠিক ফিটমেন্ট",
    finderTitle: "চেসিস নম্বর দিয়ে পার্টস খুঁজুন",
    finderText:
      "বাংলাদেশে শুধু সাল নয়, মডেল বা চেসিস নম্বর দিয়ে সঠিক পার্টস মেলানো হয়। আপনার চেসিস নম্বর ও প্রয়োজনীয় পার্টস লিখুন — অনুরোধটি সরাসরি আপনার অনুসন্ধান তালিকায় সংরক্ষিত হবে।",
    finderWhereTitle: "চেসিস নম্বর কোথায় পাবেন",
    finderWhereText:
      "ড্রাইভার পাশের দরজার ফ্রেমের প্লেটে, ইঞ্জিন বে-র ফায়ারওয়ালে, অথবা গাড়ির রেজিস্ট্রেশন কার্ডে চেসিস নম্বর লেখা থাকে (যেমন: NZE161-0123456)।",
    finderChassisLabel: "চেসিস নম্বর",
    finderChassisPlaceholder: "যেমন: NZE161-0123456",
    finderModelLabel: "গাড়ির মডেল",
    finderPartLabel: "কোন পার্টস লাগবে?",
    finderPartPlaceholder: "যেমন: এসি কম্প্রেসর, এবিএস মডিউল",
    finderOtherModel: "অন্যান্য / তালিকায় নেই",
    finderButton: "অনুসন্ধান তালিকায় সংরক্ষণ করুন",
    finderSaved: "আপনার অনুসন্ধান তালিকায় সংরক্ষিত হয়েছে।",
    finderNeedChassis: "আগে আপনার চেসিস নম্বর লিখুন।",
    finderNeedPart: "কোন পার্টস লাগবে তা জানান।",

    dholaikhalKicker: "আমাদের সোর্সিং",
    dholaikhalTitle: "ধোলাইখালের পথে সংগ্রহ করা",
    dholaikhalText:
      "পুরান ঢাকার ধোলাইখাল ১৯৬০-এর দশক থেকে বাংলাদেশের রিকন্ডিশন্ড মোটর পার্টসের ঠিকানা — হাজার হাজার বিশেষজ্ঞ দোকান, আর এমন আসল পার্টস যা নতুন আর তৈরি হয় না। আমাদের পার্টস আসে সেই একই জাপান থেকে আনা সরবরাহ থেকে, যার ওপর ঢাকার ব্যবসা কয়েক দশক ধরে ভরসা করে: নিলামের গাড়ি, জাপান থেকে আমদানিকৃত পার্টস ও বিশ্বস্ত আমদানিকারকদের কাছ থেকে যাচাই করে সংগ্রহ করা।",
    dholaikhalStat1: "ধোলাইখালে ৪,০০০–৫,০০০ বিশেষজ্ঞ দোকান",
    dholaikhalStat2: "১৯৬০-এর দশক থেকে সক্রিয় বাজার",
    dholaikhalStat3: "যে আসল পার্টস নতুন আর তৈরি হয় না",

    whyTitle: "কেন গাড়ির মালিক ও ওয়ার্কশপ কাজী মোটরস বেছে নেন",
    whySub: "সঠিক ফিটমেন্ট ও সৎ দামের ওপর ভিত্তি করে সোজাসাপ্টা পার্টস ব্যবসা।",
    why1Title: "জাপান থেকে আনা আসল পার্টস",
    why1Text:
      "জাপান থেকে আনা রিকন্ডিশন্ড আসল পার্টস — ঢাকার ধোলাইখালের ব্যবসা কয়েক দশক ধরে যে সরবরাহের ওপর ভরসা করে।",
    why2Title: "আপনার গাড়ির সঙ্গে মিলিয়ে দেওয়া হয়",
    why2Text:
      "মডেল বা চেসিস নম্বর জানান — টাকা দেওয়ার আগেই আমরা সঠিক ফিটমেন্ট মিলিয়ে দিই।",
    why3Title: "সৎ দাম",
    why3Text:
      "প্রতিটি দাম অনুসন্ধানে নিশ্চিত করা হয়। আমরা এমন দাম দিই না যা রাখতে পারব না, আর পার্টস না মিললে বিক্রি করার চেয়ে সেটা জানিয়ে দেওয়াই ভালো মনে করি।",
    why4Title: "ঢাকায় ডেলিভারি",
    why4Text:
      "WhatsApp-এ অর্ডার নিশ্চিত হলে ঢাকার ভেতরে ডেলিভারির ব্যবস্থা করা হবে।",

    cartTitle: "আপনার অনুসন্ধান তালিকা",
    cartNote:
      "দাম অনুসন্ধানে নিশ্চিত করা হয় — এই তালিকাটি আপনার ডিভাইসে সংরক্ষিত, এটি কোনো চেকআউট নয়। WhatsApp-এ পাঠালে প্রতিটি দাম জানিয়ে দেওয়া হবে।",
    cartEmptyTitle: "আপনার অনুসন্ধান তালিকা খালি।",
    cartEmptyText:
      "ক্যাটালগ থেকে পার্টস যোগ করুন বা চেসিস অনুরোধ সংরক্ষণ করুন, তারপর তালিকাটি WhatsApp-এ পাঠান।",
    cartClear: "তালিকা মুছে ফেলুন",
    cartClose: "বন্ধ করুন",
    cartQtyDecrease: "পরিমাণ কমান",
    cartQtyIncrease: "পরিমাণ বাড়ান",
    cartRemove: "তালিকা থেকে সরান",
    cartRequest: "চেসিস অনুরোধ",
    cartRequestDetail: (chassis: string, model: string, part: string) =>
      `চেসিস ${chassis} · ${model} · ${part}`,
    cartComingSoon: "কোনো অনলাইন চেকআউট নেই — এই তালিকাটি WhatsApp-এ পাঠান, আমরা দাম ও ফিটমেন্ট জানিয়ে দেব।",
    cartSendWhatsApp: "WhatsApp-এ অনুসন্ধান পাঠান",

    toastAdded: "আপনার অনুসন্ধান তালিকায় যোগ হয়েছে",
    toastRemoved: "তালিকা থেকে সরানো হয়েছে",
    toastCleared: "অনুসন্ধান তালিকা মুছে ফেলা হয়েছে",
    toastRequestSaved: "চেসিস অনুরোধ অনুসন্ধান তালিকায় সংরক্ষিত হয়েছে",

    footerTag: "জাপানি রিকন্ডিশন্ড গাড়ির পার্টস · ঢাকা, বাংলাদেশ।",
    mpNavHome: "হোম",
    mpNavCars: "গাড়ি দেখুন",
    mpNavAuctions: "লাইভ নিলাম",
    mpNavShowrooms: "শোরুম",
    mpNavParts: "পার্টস",
    mpNavContact: "যোগাযোগ",
    mpSellYourCar: "আপনার গাড়ি বিক্রি করুন",
    mpEnquiry: "অনুসন্ধান",
    mpSearchPlaceholder: "Toyota Succeed, Probox, উত্তরা খুঁজুন...",
    mpSearchLabel: "গাড়ি, শোরুম ও জায়গা খুঁজুন",
    mpHeroEyebrow: "কিনুন • বিক্রি করুন • আপগ্রেড করুন",
    mpHeroTitleA: "ভালোভাবে চালান",
    mpHeroTitleB: "আরও এগিয়ে যান",
    mpHeroSub: (showrooms: number) =>
      `ঢাকার গাড়ির মার্কেটপ্লেস — উত্তরায় আসল রিকন্ডিশন্ড গাড়ি, ${showrooms}টি শোরুম, আর আসল জাপানি পার্টস। প্রতিটি লিস্টিংয়ে কাগজপত্রের অবস্থা দেওয়া থাকে; প্রতিটি অনুসন্ধানের জবাব WhatsApp-এ একজন মানুষ দেন।`,
    mpWhatsappSupport: "WhatsApp সাপোর্ট",
    mpBrowseAllCars: "সব গাড়ি দেখুন",
    mpCarsListed: "গাড়ি আছে",
    mpShowrooms: "শোরুম",
    mpLiveAuctions: "লাইভ নিলাম",
    mpLiveTitle: "লাইভ নিলাম",
    mpLiveCopy:
      "যাচাই করা গাড়ির রিয়েল-টাইম নিলাম। নিলাম শীঘ্রই শুরু হচ্ছে — এখনও কিছু চলছে না, আর আমরা ভুয়া টাইমার বা বানানো বিড দেখাব না।",
    mpNoAuctions: "এখনও কোনো লাইভ নিলাম নেই",
    mpNoAuctionsCopy:
      "নিলামের মঞ্চ তৈরি হচ্ছে। প্রথম নিলাম শুরু হওয়ার আগ পর্যন্ত বিক্রির গাড়িগুলো দেখুন — অথবা WhatsApp-এ জানান, নিলাম শুরু হলে আমরা জানিয়ে দেব।",
    mpBrowseCars: "গাড়ি দেখুন",
    mpAskAuctions: "WhatsApp-এ নিলাম সম্পর্কে জানুন",
    mpLiveRunning: (n: number) => `${n}টি লাইভ নিলাম চলছে`,
    mpViewLive: "লাইভ নিলাম দেখুন",
    mpTrendingTitle: "জনপ্রিয় গাড়ি",
    mpTrendingCopy: "KZ MOTORS-এর নতুন গাড়িগুলো — সবশেষে তালিকাভুক্ত আগে।",
    mpViewAllCars: "সব গাড়ি দেখুন →",
    mpShowroomsTitle: "উত্তরার শোরুম",
    mpShowroomsCopy: (n: number) =>
      `উত্তরা শোরুম ডিরেক্টরির প্রথম ঝলক — ${n}টি শোরুম, শুরু হচ্ছে এই ছয়টি দিয়ে। ডিরেক্টরির ক্রমে দেখানো হচ্ছে; এটি কোনো বাছাই করা বা পেইড তালিকা নয়।`,
    mpViewAllShowrooms: (n: number) => `সব ${n}টি শোরুম দেখুন →`,
    mpBrandsTitle: "ব্র্যান্ড অনুযায়ী দেখুন",
    mpCategoriesTitle: "ক্যাটাগরি অনুযায়ী দেখুন",
    mpBrandsNote: (n: number) =>
      `এখন পর্যন্ত ${n}টি ব্র্যান্ড আছে — নতুন গাড়ি এলে আরও ব্র্যান্ড যোগ হবে।`,
    mpCategoriesNote: (n: number) => `এখন পর্যন্ত ${n} ধরনের বডি টাইপ আছে।`,
    mpRecentTitle: "সদ্য তালিকাভুক্ত",
    mpRecentCopy: "মার্কেটপ্লেসের নতুন গাড়িগুলো, সবশেষে তালিকাভুক্ত আগে।",
    mpWhyTitle: "কেন KZ MOTORS বেছে নেবেন",
    mpWhy1Title: "আসল পার্টস",
    mpWhy1Copy: (n: number) =>
      `${n}টি আসল জাপানি রিকন্ডিশন্ড পার্টস, আপনার গাড়ির মডেল বা চেসিস নম্বর দিয়ে মিলিয়ে — ইঞ্জিন, গিয়ারবক্স, ব্রেক, সাসপেনশন আরও অনেক কিছু।`,
    mpWhy2Title: "সৎ কাগজপত্র",
    mpWhy2Copy:
      "প্রতিটি লিস্টিংয়ে ফিটনেস ও ট্যাক্স টোকেনের অবস্থা দেওয়া থাকে। মেয়াদোত্তীর্ণ কাগজপত্র চুক্তির আগেই লিস্টিংয়ে জানানো হয় — কখনও লুকানো হয় না।",
    mpWhy3Title: "উত্তরার শোরুম",
    mpWhy3Copy: (n: number) =>
      `${n}টি আসল উত্তরা শোরুমের ডিরেক্টরি — সেক্টর, ধরন, রেটিং ও খোলার সময়সহ, যাতে কাছের ডিলার খুঁজে পান — WhatsApp-এ আমাদের জানান, আমরা শোরুমে পৌঁছাতে সাহায্য করব।`,
    mpWhy4Title: "WhatsApp সাপোর্ট",
    mpWhy4Copy:
      "গাড়ি, পার্টস বা শোরুমের প্রতিটি অনুসন্ধান সরাসরি WhatsApp-এ যায়। অনুসন্ধানে একজন মানুষ দাম জানিয়ে দেন — চেকআউটের চাপ নেই, বট নেই।",
    mpFaqTitle: "সচরাচর জিজ্ঞাসা",
    mpFaq1q: "KZ MOTORS থেকে গাড়ি কিনব কীভাবে?",
    mpFaq1a:
      "এই পাতা থেকে গাড়ি বেছে লিস্টিং খুলুন, তারপর WhatsApp Inquiry-তে চাপ দিন। আমরা গাড়ির কাগজপত্র যাচাই করি, উত্তরা সেক্টর ১৫, ঢাকায় দেখার ব্যবস্থা করি, আর সরাসরি চুক্তি করি — কোনো অনলাইন চেকআউট নেই, লুকানো ধাপ নেই।",
    mpFaq2q: "বিক্রির আগে গাড়ির কাগজপত্র কি যাচাই করা হয়?",
    mpFaq2a:
      "হ্যাঁ। প্রতিটি লিস্টিংয়ে কাগজপত্রের অবস্থা — ফিটনেস ও ট্যাক্স টোকেনের তারিখ — দেওয়া থাকে। মেয়াদোত্তীর্ণ কিছু থাকলে চুক্তির আগেই লিস্টিংয়ে জানানো হয়, কখনও লুকানো হয় না। যেমন, Toyota Succeed-এর ট্যাক্স টোকেন ১ জুন ২০২৬-এ মেয়াদোত্তীর্ণ হয়েছে, বিক্রির আগে নবায়ন করতে হবে বলে লিস্টিংয়ে লেখা আছে।",
    mpFaq3q: "গাড়ি বা পার্টস সম্পর্কে জানতে কীভাবে অনুসন্ধান করব?",
    mpFaq3a:
      "প্রতিটি লিস্টিংয়ে WhatsApp Inquiry বোতাম আছে, অথবা সরাসরি WhatsApp-এ +880 1625-222458 নম্বরে জানান। কোন গাড়ি বা পার্টস লাগবে জানান, আমরা দাম ও ফিটমেন্ট জানিয়ে দেব।",
    mpFaq4q: "KZ MOTORS থেকে কি গাড়ির পার্টস অর্ডার করা যায়?",
    mpFaq4a: (n: number) =>
      `হ্যাঁ। পার্টস ক্যাটালগে অ্যাক্সিও, প্রিমিও, অ্যালিয়ন, করোলা, নোয়া ও হাইএসের জন্য ${n}টি আসল জাপানি রিকন্ডিশন্ড পার্টস আছে। অনুসন্ধান তালিকায় পার্টস যোগ করে WhatsApp-এ দাম ও ফিটমেন্ট নিশ্চিত করুন — দাম অনুসন্ধানে জানানো হয়, কোনো অনলাইন চেকআউট নেই।`,
    mpFaq5q: "শোরুমে কি গিয়ে দেখা যায়?",
    mpFaq5a: (n: number) =>
      `শোরুম ডিরেক্টরিতে ${n}টি উত্তরা শোরুমের সেক্টর, ধরন, রেটিং ও খোলার সময় দেওয়া আছে। আমরা শোরুমের ফোন নম্বর বা রাস্তার ঠিকানা প্রকাশ করি না — KZ MOTORS-কে WhatsApp-এ জানান, আমরা শোরুমে পৌঁছাতে সাহায্য করব।`,
    mpFaq6q: "লাইভ নিলাম কি এখন চলে?",
    mpFaq6a:
      "এখনও না — নিলামের মঞ্চ তৈরি হচ্ছে, এখনও কোনো লাইভ নিলাম চলছে না। এখন বিক্রির গাড়িগুলো দেখুন, অথবা WhatsApp-এ জানান, নিলাম শুরু হলে আমরা জানিয়ে দেব।",
    mpContactTitle: "WhatsApp-এ আমাদের সাথে কথা বলুন",
    mpContactCopy:
      "গাড়ি, পার্টস, শোরুম, বা নিজের গাড়ি বিক্রি নিয়ে প্রশ্ন আছে? মেসেজ করুন — একজন মানুষ জবাব দেবেন, আর দাম অনুসন্ধানে জানানো হবে।",
    mpChatWhatsapp: "WhatsApp-এ চ্যাট করুন",
    mpFinderBrand: "ব্র্যান্ড",
    mpFinderModel: "মডেল",
    mpFinderPrice: "দামের সীমা (টাকা)",
    mpFinderBody: "বডি টাইপ",
    mpFinderSearch: "খুঁজুন",
    mpFinderAllBrands: "সব ব্র্যান্ড",
    mpFinderAllModels: "সব মডেল",
    mpFinderAllBodies: "সব বডি টাইপ",
    mpFinderAnyPrice: "যেকোনো দাম",
    mpFinderUnder: "এর নিচে",
    mpFinderAbove: "ও তার বেশি",
    footerHonest:
      "সৎ কথা: সব পার্টসই জাপান থেকে আনা রিকন্ডিশন্ড। অর্ডারের আগে প্রতিটি দাম অনুসন্ধানে নিশ্চিত করা হয় — আমরা এমন দাম দিই না যা রাখতে পারব না। পাওয়া যাবে কি না, তা অনুসন্ধানে জানানো হয়।",
    footerMade: "ঢাকা, বাংলাদেশ",
    footerCatalogue: "ক্যাটালগ",
    footerHelp: "তথ্য",
  },
};
