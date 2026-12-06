"use client";

import { useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import LangSwitch from "./LangSwitch";

export default function Nav({ className = "" }: { className?: string }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const links = [
    { href: `/${locale}#industries`, label: t("industries") },
    { href: `/${locale}#products`, label: t("products") },
    { href: `/${locale}#platform`, label: t("platform") },
    { href: `/${locale}/docs`, label: t("docs") },
    { href: `/${locale}#company`, label: t("company") },
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-4 px-5 py-4 md:px-12 border-b border-white/10 backdrop-blur-md bg-[#1f2228]/75 ${className}`} onKeyDown={(event) => {
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }}>
      <Link href={`/${locale}`} className="block shrink-0 transition-opacity hover:opacity-75" aria-label="7Dawn">
        <Image
          src="/7dawn-logo-white.svg"
          alt=""
          width={450}
          height={104}
          className="h-7 w-auto"
          loading="eager"
        />
      </Link>
      <ul className="hidden lg:flex gap-7 list-none">
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} className="text-white text-sm transition-colors hover:text-white/50">{l.label}</a>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3">
        <a href={`/${locale}#contact`} className="btn btn-secondary hidden px-4 py-2 md:inline-flex">
          {t("contact")}
        </a>
        <LangSwitch />
        <button ref={menuButton} type="button" className="min-h-11 min-w-11 border border-white/20 px-2 text-xs text-white lg:hidden" aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? t("close") : t("menu")}</button>
      </div>
      {menuOpen && <div id="mobile-navigation" className="absolute top-full left-0 right-0 border-b border-white/20 bg-[#1f2228] px-5 py-4 lg:hidden">
        {[...links, { href: `/${locale}#contact`, label: t("contact") }].map((link) => <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center border-b border-white/10 text-sm text-white">{link.label}</a>)}
      </div>}
    </nav>
  );
}
