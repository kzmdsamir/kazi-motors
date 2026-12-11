import Link from "next/link";
import { SELL_YOUR_CAR_MESSAGE, WHATSAPP_LINK } from "@/lib/config/contact";
import { waLink } from "@/lib/whatsapp";
import { LogoMark } from "@/components/Logo";
import { T } from "@/components/T";

const SELL_MESSAGE = SELL_YOUR_CAR_MESSAGE;

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-obsidian-border bg-obsidian text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-lg">
            <div className="flex items-center gap-2.5">
              <LogoMark size={36} />
              <p className="text-lg font-extrabold tracking-tight text-white">
                KZ <span className="text-crimson">MOTORS</span>
              </p>
            </div>
            <p className="mt-3 text-sm font-bold tracking-wide text-white">
              <T en="DRIVE BETTER • GO FURTHER" bn="চালুন ভালো • এগিয়ে যান" />
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              <T
                en={
                  <>
                    Dhaka&apos;s car marketplace — genuine reconditioned cars,
                    Uttara showrooms, live auctions, and genuine Japanese car
                    parts, with honest papers and WhatsApp support.
                  </>
                }
                bn={
                  <>
                    ঢাকার গাড়ির মার্কেটপ্লেস — আসল রিকনডিশনড গাড়ি, উত্তরার
                    শোরুম, লাইভ নিলাম আর আসল জাপানি গাড়ির পার্টস — সৎ
                    কাগজপত্র ও WhatsApp সাপোর্টসহ।
                  </>
                }
              />
            </p>
            <p className="mt-4 text-sm text-slate-300">
              <T en="WhatsApp:" bn="WhatsApp:" />{" "}
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-white transition hover:text-crimson"
              >
                +880 1625-222458
              </a>
            </p>
            <p className="mt-1 text-sm text-slate-400">
              <T en="Dhaka, Bangladesh" bn="ঢাকা, বাংলাদেশ" />
            </p>
          </div>

          <nav className="flex flex-wrap gap-12 text-sm sm:gap-16" aria-label="Footer">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                <T en="Marketplace" bn="মার্কেটপ্লেস" />
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/cars" className="transition hover:text-white">
                    <T en="Explore Cars" bn="গাড়ি ঘুরে দেখুন" />
                  </Link>
                </li>
                <li>
                  <Link href="/auctions" className="transition hover:text-white">
                    <T en="Live Auctions" bn="লাইভ নিলাম" />
                  </Link>
                </li>
                <li>
                  <Link href="/showrooms" className="transition hover:text-white">
                    <T en="Showrooms" bn="শোরুম" />
                  </Link>
                </li>
                <li>
                  <Link href="/parts" className="transition hover:text-white">
                    <T en="Parts" bn="পার্টস" />
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                <T en="Company" bn="কোম্পানি" />
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/#about" className="transition hover:text-white">
                    <T en="About" bn="আমাদের সম্পর্কে" />
                  </Link>
                </li>
                <li>
                  <Link href="/#contact" className="transition hover:text-white">
                    <T en="Contact" bn="যোগাযোগ" />
                  </Link>
                </li>
                <li>
                  <a
                    href={waLink(SELL_MESSAGE)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-white"
                  >
                    <T en="Sell Your Car" bn="গাড়ি বিক্রি করুন" />
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                <T en="Legal" bn="আইনি" />
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/privacy" className="transition hover:text-white">
                    <T en="Privacy" bn="গোপনীয়তা" />
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="transition hover:text-white">
                    <T en="Admin login" bn="অ্যাডমিন লগইন" />
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition hover:text-white">
                    <T en="Terms" bn="শর্তাবলি" />
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-10 border-t border-obsidian-border pt-5 text-xs text-slate-400">
          © {year} KZ MOTORS · <T en="Dhaka, Bangladesh" bn="ঢাকা, বাংলাদেশ" />
        </div>
      </div>
    </footer>
  );
}
