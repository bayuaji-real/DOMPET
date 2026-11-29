"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface LandingPricingProps {
  isLoggedIn?: boolean;
}

export function LandingPricing({ isLoggedIn = false }: LandingPricingProps) {
  const [proDuration, setProDuration] = React.useState<"1" | "6" | "12">("12");

  const proFeatures = [
    "Unlimited catat transaksi pakai foto struk (OCR AI)",
    "Unlimited catat transaksi via pesan suara (Voice Note)",
    "Unlimited konsultasi pribadi dengan Ruby AI",
    "Analisis pola pengeluaran & skor kesehatan finansial",
    "Fitur Split Bill struk resto otomatis bagi pajak",
    "Dompet bersama untuk pasangan atau keluarga",
    "Perencana lengkap: Dana Darurat, Pensiun, Target Beli, & Lunasi Utang",
    "Tanpa batas target tabungan & tagihan rutin",
  ];

  const basicFeatures = [
    "Catat transaksi manual tanpa batas",
    "Multi-dompet (Bank, E-Wallet, Tunai)",
    "Hingga 3 target tabungan & 5 tagihan rutin",
    "Grafik ringkasan arus kas bulanan",
    "Gratis kuota cicip AI Ruby setiap hari",
    "Ekspor mutasi ke CSV untuk Excel",
  ];

  const plans = [
    {
      id: "basic" as const,
      name: "Basic",
      crown: false,
      tag: "Paket Pemula",
      badge: "Gratis Selamanya",
      originalPrice: null,
      price: "Rp0",
      period: "selamanya",
      daily: null,
      description: "Untuk kamu yang baru mau mulai membiasakan diri mencatat aliran uang.",
      features: basicFeatures,
      primaryCta: {
        text: isLoggedIn ? "Buka Dashboard" : "Daftar Gratis",
        href: "/login",
      },
      secondaryCta: null,
    },
    {
      id: "1" as const,
      name: "Pro 1 Bulan",
      crown: true,
      tag: "Fleksibel",
      badge: "Bebas Komitmen",
      originalPrice: "Rp20.000",
      price: "Rp15.000",
      period: "/ bulan",
      daily: "Cuma Rp500 / hari, coba dulu sebulan",
      description: "Sangat terjangkau untuk kamu yang ingin mencoba kenyamanan hidup tanpa ribet.",
      features: proFeatures,
      primaryCta: {
        text: "Pilih Pro 1 Bulan",
        href: "/login",
      },
      secondaryCta: {
        text: "Mulai Coba Gratis 7 Hari",
        href: "/login",
      },
    },
    {
      id: "6" as const,
      name: "Pro 6 Bulan",
      crown: true,
      tag: "Setengah Tahun",
      badge: "Hemat 58%",
      originalPrice: "Rp120.000",
      price: "Rp50.000",
      period: "/ 6 bulan",
      daily: "Cuma Rp277 / hari",
      description: "Pilihan pas untuk komitmen rencana keuangan setengah tahun yang terarah.",
      features: proFeatures,
      primaryCta: {
        text: "Pilih Pro 6 Bulan",
        href: "/login",
      },
      secondaryCta: {
        text: "Mulai Coba Gratis 7 Hari",
        href: "/login",
      },
    },
    {
      id: "12" as const,
      name: "Pro 12 Bulan",
      crown: true,
      tag: "Akses 1 Tahun",
      badge: "Hemat 59%",
      originalPrice: "Rp240.000",
      price: "Rp99.000",
      period: "/ tahun",
      daily: "✨ Cuma Rp271 / hari",
      description: "Paling hemat. Cuma seharga 3 cup kopi untuk ketenangan finansial setahun penuh.",
      features: proFeatures,
      primaryCta: {
        text: "Pilih Pro 12 Bulan",
        href: "/login",
      },
      secondaryCta: {
        text: "Mulai Coba Gratis 7 Hari",
        href: "/login",
      },
    },
  ];

  const activeProPlan = plans.find((p) => p.id === proDuration) || plans[3];
  const basicPlan = plans[0];

  return (
    <section id="paket" className="py-14 sm:py-24 border-b-2 border-border/80 bg-gradient-to-b from-background via-teal-950/[0.03] to-muted/40 dark:from-background dark:via-teal-950/20 dark:to-zinc-900/40 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header without PAGE 06 Indicator */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-10 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold border border-emerald-500/25 shadow-2xs">
            <Sparkles className="size-3.5 shrink-0" />
            <span>Pilihan Paket & Investasi</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            Investasi Terkecil untuk Ketenangan Finansial Jangka Panjang
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Coba semua fitur Pro gratis 7 hari. Bayar mudah dengan QRIS dari bank atau e-wallet mana saja.
          </p>
        </div>

        {/* UNIFIED 2-CARD PRICING (Desktop: 2 columns side by side, Mobile: stacked) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto items-stretch">
          {/* Card 1: Basic */}
          <div className="rounded-3xl p-6 sm:p-8 border border-border/80 bg-card shadow-xs flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {basicPlan.tag}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-muted text-muted-foreground">
                  {basicPlan.badge}
                </span>
              </div>

              <h3 className="text-2xl font-extrabold text-foreground">
                {basicPlan.name}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                {basicPlan.description}
              </p>

              <div className="mt-5 mb-1">
                <div className="h-5 sm:h-6 mb-1" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-4xl font-black text-foreground">
                    {basicPlan.price}
                  </span>
                  <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">{basicPlan.period}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-6">
                Tanpa biaya selamanya
              </p>

              <ul className="space-y-3 text-xs sm:text-sm text-foreground/85 border-t border-border/60 pt-5">
                {basicPlan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <Check className="size-4 shrink-0 mt-0.5 text-muted-foreground" strokeWidth={2.5} />
                    <span className="leading-snug">{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-8 mt-auto">
              <Link
                href={basicPlan.primaryCta.href}
                className="w-full flex items-center justify-center gap-1.5 min-h-[48px] py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-black transition-all active:scale-98 bg-muted/80 hover:bg-muted text-foreground border border-border/80 shadow-xs"
              >
                <span>{basicPlan.primaryCta.text}</span>
              </Link>
            </div>
          </div>

          {/* Card 2: Pro with Duration Selector & Strikethrough Pricing */}
          <div className="rounded-3xl p-6 sm:p-8 border-2 border-teal-500 bg-gradient-to-b from-teal-500/10 via-card to-card shadow-xl shadow-teal-500/10 flex flex-col justify-between relative transition-all">
            {/* Best Seller Highlighted Badge for 12 Bulan */}
            {proDuration === "12" && (
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-xs font-black shadow-md flex items-center gap-1.5 whitespace-nowrap">
                <span>👍</span>
                <span>Best Seller</span>
              </div>
            )}

            <div>
              {/* Duration Selector Tabs */}
              <div className="mb-5 mt-1">
                <p className="text-xs font-bold text-muted-foreground mb-2">Pilih Periode Langganan:</p>
                <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-muted/60 border border-border/80">
                  {(["1", "6", "12"] as const).map((dur) => {
                    const isDurActive = proDuration === dur;
                    const durLabel = dur === "1" ? "1 Bulan" : dur === "6" ? "6 Bulan" : "12 Bulan";
                    return (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setProDuration(dur)}
                        className={cn(
                          "py-2.5 px-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer min-h-[44px] flex items-center justify-center text-center",
                          isDurActive
                            ? "bg-teal-600 text-white shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {durLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pro Sub-Header */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  {activeProPlan.tag}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-600 text-white">
                  {activeProPlan.badge}
                </span>
              </div>

              {/* Plan Name */}
              <h3 className="text-2xl font-extrabold text-foreground flex items-center gap-1.5">
                <span>{activeProPlan.name}</span>
                <span className="text-base">👑</span>
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                {activeProPlan.description}
              </p>

              {/* Price with Original Price Strikethrough on its own top line */}
              <div className="mt-5 mb-1">
                {activeProPlan.originalPrice ? (
                  <div className="text-sm sm:text-base text-muted-foreground line-through font-semibold leading-tight mb-1">
                    {activeProPlan.originalPrice}
                  </div>
                ) : (
                  <div className="h-5 sm:h-6 mb-1" />
                )}
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-4xl font-black text-foreground">
                    {activeProPlan.price}
                  </span>
                  <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">
                    {activeProPlan.period}
                  </span>
                </div>
              </div>

              {/* Daily note */}
              <div className="h-5 mb-5">
                <p className="text-xs sm:text-sm font-bold leading-tight text-teal-600 dark:text-teal-400">
                  {activeProPlan.daily}
                </p>
              </div>

              {/* Shared Pro Features List (Rendered once) */}
              <ul className="space-y-3 text-xs sm:text-sm text-foreground/85 border-t border-border/60 pt-5">
                {proFeatures.map((f, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <Check className="size-4 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" strokeWidth={2.5} />
                    <span className="leading-snug">{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pro Action Buttons */}
            <div className="pt-8 space-y-3 mt-auto">
              <Link
                href={activeProPlan.primaryCta.href}
                className="w-full flex items-center justify-center gap-2 min-h-[48px] py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-black transition-all active:scale-98 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white shadow-md shadow-teal-700/20"
              >
                {proDuration === "12" && <span>👍</span>}
                <span>{activeProPlan.primaryCta.text}</span>
                <ArrowRight className="size-4" />
              </Link>

              {activeProPlan.secondaryCta && (
                <Link
                  href={activeProPlan.secondaryCta.href}
                  className="w-full flex items-center justify-center min-h-[44px] py-2 text-xs sm:text-sm font-bold text-teal-700 dark:text-teal-300 hover:underline transition-all"
                >
                  <span>{activeProPlan.secondaryCta.text}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Trust & Guarantee Callout */}
        <div className="mt-10 p-5 rounded-3xl bg-muted/40 border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-4" />
            </div>
            <div>
              <p className="font-bold text-foreground">Kemudahan Pembayaran QRIS Resmi</p>
              <p>Mendukung BCA, Mandiri, BRI, BNI, GoPay, OVO, ShopeePay, Dana, & LinkAja.</p>
            </div>
          </div>
          <div className="text-center sm:text-right shrink-0">
            <p className="font-bold text-foreground">Tanpa Potongan Langganan Otomatis Liar</p>
            <p>Kamu memegang kendali penuh kapan ingin memperpanjang.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
