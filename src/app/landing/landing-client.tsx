"use client";

import * as React from "react";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingRealityCheck } from "@/components/landing/landing-reality-check";
import { LandingInteractiveDemos } from "@/components/landing/landing-interactive-demos";
import { LandingRubyChat } from "@/components/landing/landing-ruby-chat";
import { LandingFeaturesGrid } from "@/components/landing/landing-features-grid";
import { LandingPricing } from "@/components/landing/landing-pricing";
import { LandingFaq } from "@/components/landing/landing-faq";
import { LandingFooter } from "@/components/landing/landing-footer";

interface LandingClientProps {
  isLoggedIn?: boolean;
}

/** Apakah halaman dibuka dari aplikasi yang terpasang di layar utama (bukan tab browser biasa). */
function isInstalledApp(): boolean {
  try {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.matchMedia("(display-mode: minimal-ui)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export function LandingClient({ isLoggedIn: initialIsLoggedIn = false }: LandingClientProps) {
  const [isLoggedIn, setIsLoggedIn] = React.useState(initialIsLoggedIn);

  React.useEffect(() => {
    // Aplikasi terpasang (termasuk yang dipasang sebelum start_url diubah) tidak perlu halaman iklan:
    // langsung ke halaman masuk (yang sudah login otomatis diteruskan ke Beranda oleh middleware).
    // Kecuali kalau dibuka sengaja dari tautan di dalam aplikasi (mis. "Lihat Fitur" di halaman masuk).
    const fromInside = !!document.referrer && document.referrer.startsWith(window.location.origin);
    if (isInstalledApp() && !fromInside) {
      window.location.replace("/login");
      return;
    }
    // Beri tahu splash screen bahwa landing page sudah siap dimuat
    window.dispatchEvent(new Event("dompet_ready"));

    // Cek status sesi login pengguna di client secara non-blocking
    try {
      import("@/lib/supabase/client")
        .then(({ createClient }) => {
          createClient()
            .auth.getUser()
            .then(({ data }) => {
              if (data?.user) setIsLoggedIn(true);
            })
            .catch(() => {});
        })
        .catch(() => {});
    } catch {}
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-teal-500/20 selection:text-teal-900 dark:selection:text-teal-200">
      <LandingNavbar isLoggedIn={isLoggedIn} />
      <main>
        <LandingHero isLoggedIn={isLoggedIn} />
        <LandingRealityCheck />
        <LandingInteractiveDemos />
        <div id="mode-gajian" className="-mt-16 pt-16" />
        <LandingRubyChat />
        <LandingFeaturesGrid />
        <LandingPricing isLoggedIn={isLoggedIn} />
        <LandingFaq />
      </main>
      <LandingFooter isLoggedIn={isLoggedIn} />
    </div>
  );
}
