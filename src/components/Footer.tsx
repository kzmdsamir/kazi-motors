import Link from "next/link";
import { SELL_YOUR_CAR_MESSAGE, WHATSAPP_LINK } from "@/lib/config/contact";
import { waLink } from "@/lib/whatsapp";
import { LogoMark } from "@/components/Logo";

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
              DRIVE BETTER • GO FURTHER
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Dhaka&apos;s car marketplace — genuine reconditioned cars,
              Uttara showrooms, live auctions, and genuine Japanese car parts,
              with honest papers and WhatsApp support.
            </p>
            <p className="mt-4 text-sm text-slate-300">
              WhatsApp:{" "}
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-white transition hover:text-crimson"
              >
                +880 1625-222458
              </a>
            </p>
            <p className="mt-1 text-sm text-slate-400">Dhaka, Bangladesh</p>
          </div>

          <nav className="flex flex-wrap gap-12 text-sm sm:gap-16" aria-label="Footer">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                Marketplace
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/cars" className="transition hover:text-white">
                    Explore Cars
                  </Link>
                </li>
                <li>
                  <Link href="/auctions" className="transition hover:text-white">
                    Live Auctions
                  </Link>
                </li>
                <li>
                  <Link href="/showrooms" className="transition hover:text-white">
                    Showrooms
                  </Link>
                </li>
                <li>
                  <Link href="/parts" className="transition hover:text-white">
                    Parts
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                Company
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/#about" className="transition hover:text-white">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/#contact" className="transition hover:text-white">
                    Contact
                  </Link>
                </li>
                <li>
                  <a
                    href={waLink(SELL_MESSAGE)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-white"
                  >
                    Sell Your Car
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                Legal
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/privacy" className="transition hover:text-white">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="transition hover:text-white">
                    Admin login
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition hover:text-white">
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-10 border-t border-obsidian-border pt-5 text-xs text-slate-400">
          © {year} KZ MOTORS · Dhaka, Bangladesh
        </div>
      </div>
    </footer>
  );
}
