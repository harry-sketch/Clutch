import Link from "next/link";
import { FiCreditCard } from "react-icons/fi";

export const Navbar = () => (
  <header className="sticky top-0 z-50 w-full shrink-0 border-b border-zinc-800 bg-[#09090b]">
    <div className="flex h-14 items-center justify-between px-4 sm:h-16 sm:px-6">
      <Link
        className="text-xl font-black tracking-tight text-emerald-400 sm:text-2xl"
        href="/"
      >
        PHIX.ai
      </Link>

      <nav className="flex items-center gap-3 sm:gap-6">
        <span className="hidden cursor-pointer text-sm text-zinc-200 transition hover:text-white md:block">
          Explore
        </span>

        <span className="hidden cursor-pointer text-sm text-zinc-200 transition hover:text-white md:block">
          Portfolio
        </span>

        <button
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 sm:px-4 sm:py-2.5 sm:text-sm"
          type="button"
        >
          <FiCreditCard size={16} />
          Connect Wallet
        </button>
      </nav>
    </div>
  </header>
);
