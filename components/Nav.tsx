"use client";

import { useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import LangSwitch from "./LangSwitch";

function Logo() {
  return (
    <svg viewBox="380 560 1730 490" className="h-6 w-auto" aria-hidden="true">
      <g transform="translate(0, 1664) scale(0.1, -0.1)" fill="currentColor" fillRule="evenodd">
        <path d="M14059 10847 c25 -9 49 -14 53 -11 5 3 16 0 24 -7 8 -6 28 -12 44 -11 17 0 30 -4 30 -9 0 -5 9 -9 19 -9 11 0 22 -4 26 -10 3 -5 12 -7 19 -4 7 3 19 -2 26 -10 7 -9 17 -13 22 -10 5 3 17 0 26 -8 9 -8 31 -20 47 -28 91 -44 355 -279 355 -316 0 -8 4 -14 8 -14 7 0 17 -16 59 -95 32 -60 68 -176 83 -268 12 -76 5 -306 -11 -321 -5 -6 -9 0 -9 16 0 37 -57 186 -80 208 -3 3 -29 34 -57 70 -53 67 -177 185 -219 208 -13 7 -24 17 -24 22 0 6 -4 10 -9 10 -5 0 -33 16 -62 35 -30 19 -59 35 -66 35 -7 0 -13 4 -13 10 0 5 -6 7 -13 4 -8 -3 -20 2 -27 11 -7 8 -16 15 -21 15 -4 0 -20 5 -36 12 -15 6 -32 10 -37 9 -4 -1 -13 2 -20 7 -12 10 -89 31 -146 40 -113 19 -385 -2 -420 -32 -8 -7 -37 -19 -65 -26 -45 -12 -89 -31 -207 -91 -37 -19 -146 -105 -183 -145 -80 -87 -95 -104 -95 -113 0 -5 -3 -11 -7 -13 -10 -4 -73 -106 -73 -117 0 -5 -10 -20 -21 -35 -29 -37 -68 -152 -69 -201 0 -30 -3 -36 -10 -24 -16 27 -13 316 4 389 28 121 37 154 45 165 4 5 13 30 20 55 7 25 16 47 20 50 3 3 16 25 28 50 12 25 30 54 40 65 10 11 24 32 32 47 33 65 245 236 351 284 98 45 136 60 170 69 3 1 17 7 32 13 15 6 64 18 109 27 45 8 84 17 86 19 10 10 184 -3 222 -17z m-4259 -1429 l0 -1002 -72 80 c-40 43 -141 149 -225 235 l-153 155 0 544 0 544 222 223 c123 123 224 223 225 223 2 0 3 -451 3 -1002z m-2996 75 l-7 -268 -97 -125 c-100 -129 -315 -418 -669 -900 -537 -732 -1121 -1517 -1234 -1657 -52 -66 -62 -74 -120 -91 -34 -11 -181 -58 -326 -106 -145 -47 -266 -84 -269 -82 -2 3 33 53 79 113 129 168 103 134 491 658 53 72 183 248 290 391 106 144 256 346 333 450 288 390 965 1292 1029 1372 36 45 66 83 66 85 0 1 -522 2 -1160 2 -1061 0 -1158 1 -1142 16 9 9 86 73 170 143 84 71 185 159 225 197 l72 68 1138 1 1139 0 -8 -267z m11050 -450 c-120 -182 -441 -741 -924 -1611 -135 -243 -248 -441 -251 -442 -3 0 -13 17 -23 38 -21 45 -90 166 -162 284 l-53 87 68 118 c38 65 139 244 224 398 159 288 271 489 444 795 98 174 98 175 143 189 144 43 376 116 445 141 106 37 112 37 89 3z m-3708 -675 c-3 -381 -5 -807 -6 -945 l0 -253 -205 0 -205 0 0 945 0 945 211 0 211 0 -6 -692z m1463 276 c1 -6 -38 -81 -85 -165 -48 -85 -131 -239 -186 -344 -55 -104 -155 -287 -221 -405 -66 -118 -143 -258 -172 -310 -28 -52 -151 -275 -272 -495 -121 -220 -234 -426 -249 -457 l-28 -58 -338 0 -338 0 0 215 0 215 220 0 220 0 12 28 c7 15 30 56 52 92 21 36 123 216 226 400 103 184 235 418 292 520 298 528 424 752 461 820 22 41 54 100 72 130 18 30 54 95 80 144 l48 89 103 -204 c57 -112 103 -209 103 -215z m-3134 349 c3 -10 161 -175 350 -368 l345 -350 -3 -928 -2 -928 -57 68 c-31 37 -126 142 -212 233 l-156 165 2 383 3 382 -925 0 -925 0 -187 -187 -186 -186 166 -163 167 -163 668 -1 669 0 224 -217 c123 -120 224 -220 224 -223 0 -3 -438 -4 -973 -4 l-972 2 -302 293 -302 294 0 155 -1 155 327 328 328 327 1003 0 1003 0 -3 34 c-3 29 -32 64 -216 250 l-213 216 -827 0 -826 0 -226 225 -226 225 1127 0 c1065 0 1128 -1 1134 -17z m7933 -198 c92 -94 242 -248 335 -342 l167 -172 0 -938 -1 -938 -20 25 c-12 13 -111 118 -220 231 l-200 207 0 638 1 639 -204 207 -205 208 -701 0 -701 1 -204 -213 -204 -213 -1 -635 0 -635 -222 -222 c-122 -123 -223 -223 -224 -223 -1 0 0 417 3 926 l5 927 117 116 c172 172 556 581 559 597 3 12 138 14 860 16 846 3 857 3 875 -17 10 -11 94 -97 185 -190z m-11306 149 c73 -78 665 -666 679 -674 7 -5 10 -181 9 -576 l0 -569 -313 -312 -312 -313 -922 0 c-754 0 -923 2 -930 13 -4 8 -51 53 -103 102 -52 49 -184 175 -292 281 l-198 192 0 593 0 593 143 146 c207 211 486 505 516 545 l26 34 822 1 822 0 53 -56z m6748 -714 c296 -547 640 -1167 723 -1300 l40 -64 -18 -31 c-42 -70 -159 -284 -191 -347 -19 -37 -38 -68 -42 -68 -4 0 -25 35 -47 78 -23 42 -95 174 -162 292 -133 237 -362 654 -483 880 -43 80 -112 208 -153 284 -76 140 -76 140 -58 165 20 28 147 241 200 334 18 32 37 55 41 50 4 -4 71 -127 150 -273z M7361 8351 l-201 -209 0 -439 0 -440 178 -167 177 -166 740 0 740 0 177 178 177 177 1 427 1 427 -213 211 -212 210 -682 0 -682 0 -201 -209z"/>
      </g>
    </svg>
  );
}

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
      <Link href={`/${locale}`} className="block text-white transition-colors hover:text-white/50" aria-label="7dawn">
        <Logo />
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
