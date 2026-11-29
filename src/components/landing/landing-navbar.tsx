"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sparkles, ArrowRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface LandingNavbarProps {
  isLoggedIn?: boolean;
}

interface NavLinkItem {
  label: string;
  href: string;
}

export function LandingNavbar({ isLoggedIn = false }: LandingNavbarProps) {
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const navLinks: NavLinkItem[] = [
    { label: "Fitur Cerdas", href: "#fitur" },
    { label: "Demo AI", href: "#demo-ai" },
    { label: "Mode Gajian", href: "#mode-gajian" },
    { label: "Paket & Harga", href: "#paket" },
    { label: "Tanya Jawab", href: "#faq" },
  ];

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "bg-background/90 backdrop-blur-md border-b border-border/80 shadow-xs py-2 sm:py-3"
          : "bg-background/60 backdrop-blur-xs py-2.5 sm:py-4"
      )}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between min-h-[52px] sm:min-h-[56px]">
        {/* Brand */}
        <Link href="/landing" className="flex items-center gap-2 sm:gap-2.5 group flex-1 min-w-0 pr-1">
          <Image
            src="/logo.svg"
            alt="Logo Dompetku"
            width={32}
            height={32}
            className="size-7 sm:size-8 object-contain group-hover:scale-105 transition-transform drop-shadow-sm shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-extrabold text-base sm:text-lg tracking-tight text-foreground leading-tight truncate">
              Dompetku
            </span>
            <span className="text-[10px] text-muted-foreground hidden sm:block leading-tight">
              Keuangan Pribadi & AI
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2 mx-4">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Action Group: Mobile order [Theme Toggle] [Daftar Gratis] [Hamburger] */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Theme Toggle (Min 44x44px target) */}
          <div className="size-11 flex items-center justify-center shrink-0">
            <ThemeToggle />
          </div>

          {/* Daftar Gratis CTA: Always visible on mobile & desktop */}
          <Link
            href="/login"
            className="min-h-[44px] inline-flex items-center justify-center text-xs font-bold px-3 py-2 rounded-xl text-foreground hover:bg-muted/80 border border-border/80 bg-card shadow-2xs transition-all active:scale-95 shrink-0 whitespace-nowrap"
          >
            {isLoggedIn ? "Buka Dashboard" : "Daftar Gratis"}
          </Link>

          {/* Desktop Only: Coba Pro Gratis (Moved into hamburger on mobile) */}
          <Link
            href="/login"
            className="hidden lg:inline-flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-extrabold px-4 py-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white shadow-md shadow-teal-700/20 active:scale-95 transition-all shrink-0 whitespace-nowrap"
          >
            <Sparkles className="size-3.5 shrink-0" />
            <span>{isLoggedIn ? "Aplikasi" : "Coba Pro Gratis"}</span>
            <ArrowRight className="size-3.5" />
          </Link>

          {/* Mobile hamburger (Min 44x44px target) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden size-11 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors active:scale-95 flex items-center justify-center shrink-0"
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-border/80 bg-background/98 backdrop-blur-xl px-4 pt-3 pb-6 space-y-3 animate-in slide-in-from-top-2 duration-200 shadow-xl">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold text-foreground hover:bg-muted transition-colors active:scale-98 min-h-[44px]"
              >
                <span>{link.label}</span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-border/60 flex flex-col gap-2.5">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 text-white text-xs font-extrabold shadow-sm active:scale-98 min-h-[44px]"
            >
              <Sparkles className="size-4 shrink-0" />
              <span>{isLoggedIn ? "Buka Aplikasi" : "Coba Pro Gratis"}</span>
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center py-2.5 rounded-xl text-xs font-bold text-foreground bg-muted/60 hover:bg-muted border border-border/70 transition-colors min-h-[44px]"
            >
              {isLoggedIn ? "Buka Dashboard" : "Masuk ke Akun"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
