"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  LogIn,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { FullscreenToggle } from "@/components/fullscreen-toggle";

function VerifiedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const errorParam = searchParams.get("error");
  const errorDescParam = searchParams.get("error_description");

  const [hasError, setHasError] = React.useState<boolean>(Boolean(errorParam));
  const [errorMessage, setErrorMessage] = React.useState<string>(
    errorDescParam ||
      (errorParam
        ? "Tautan verifikasi ini sudah kedaluwarsa, tidak valid, atau pernah digunakan sebelumnya."
        : "")
  );

  const [resendEmail, setResendEmail] = React.useState("");
  const [cooldown, setCooldown] = React.useState(0);
  const [resending, setResending] = React.useState(false);
  const [resendStatus, setResendStatus] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Periksa hash fragment jika Supabase mengembalikan token atau error lewat hash (#access_token atau #error)
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const hash = window.location.hash.substring(1);
    if (!hash) return;

    const params = new URLSearchParams(hash);
    const hashError = params.get("error");
    const hashErrorDesc = params.get("error_description");

    if (hashError) {
      setHasError(true);
      setErrorMessage(
        hashErrorDesc ||
          "Tautan verifikasi ini sudah kedaluwarsa, tidak valid, atau pernah digunakan sebelumnya."
      );
    } else if (params.get("access_token") && params.get("refresh_token")) {
      // Set session di client
      const supabase = createClient();
      supabase.auth
        .setSession({
          access_token: params.get("access_token")!,
          refresh_token: params.get("refresh_token")!,
        })
        .then(() => {
          setHasError(false);
        });
    }
  }, []);

  // Cooldown timer untuk tombol kirim ulang
  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail || cooldown > 0 || resending) return;

    setResending(true);
    setResendStatus(null);

    try {
      const supabase = createClient();
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: resendEmail,
        options: {
          emailRedirectTo: `${origin}/auth/confirm`,
        },
      });

      if (error) {
        setResendStatus({
          type: "error",
          text: error.message,
        });
      } else {
        setResendStatus({
          type: "success",
          text: `Tautan verifikasi baru berhasil dikirim ke ${resendEmail}. Silakan periksa kotak masuk atau spam email kamu.`,
        });
        setCooldown(60);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan sistem.";
      setResendStatus({ type: "error", text: msg });
    } finally {
      setResending(false);
    }
  };

  const handleStartUsing = () => {
    router.push("/");
    router.refresh();
  };

  return (
    <div className="relative min-h-dvh flex items-center justify-center overflow-x-clip bg-background px-4 py-12">
      {/* Background Aurora */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 45% at 50% 0%, rgba(20,184,166,0.20) 0%, rgba(20,184,166,0) 70%), radial-gradient(45% 40% at 100% 35%, rgba(16,185,129,0.14) 0%, rgba(16,185,129,0) 70%), radial-gradient(50% 40% at 0% 100%, rgba(13,148,136,0.14) 0%, rgba(13,148,136,0) 70%)",
        }}
      />

      {/* Top right Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1">
        <FullscreenToggle />
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-[420px]">
        {/* Brand Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/icons/icon-512.png"
            alt="Logo Dompetku"
            width={80}
            height={80}
            priority
            className="mb-2 h-[80px] w-[80px] drop-shadow-[0_8px_18px_rgba(13,148,136,0.35)]"
          />
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Dompetku
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Keuangan Pribadi &amp; AI
          </p>
        </div>

        {/* Card View */}
        <div className="rounded-3xl border border-white/20 dark:border-white/10 bg-card/85 dark:bg-card/70 backdrop-blur-2xl shadow-2xl shadow-teal-950/20 p-6 sm:p-7 space-y-5 animate-in fade-in zoom-in-95 duration-200">
          {!hasError ? (
            /* ================= STATE 1: SUKSES VERIFIKASI ================= */
            <div className="space-y-5 text-center">
              <div className="mx-auto h-16 w-16 rounded-3xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400 shadow-inner">
                <CheckCircle2 className="h-9 w-9 text-emerald-500 animate-in zoom-in-50 duration-300" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold text-foreground tracking-tight">
                  Email Berhasil Diverifikasi!
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-xs mx-auto">
                  Akun Dompetku kamu sudah aktif. Yuk, mulai kelola keuanganmu!
                </p>
              </div>

              {/* Highlight Perks Card */}
              <div className="rounded-2xl border border-border/80 bg-muted/30 p-3.5 text-left text-xs space-y-2">
                <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-semibold text-[11px]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Siap digunakan sepenuhnya:</span>
                </div>
                <div className="text-[11px] text-muted-foreground space-y-1">
                  <p>✓ Catat transaksi harian dengan Scan Struk AI</p>
                  <p>✓ Input cepat dengan Voice Note Bahasa Indonesia</p>
                  <p>✓ Privasi 100% aman terlindungi</p>
                </div>
              </div>

              {/* Primary CTA */}
              <div className="pt-2">
                <Button
                  type="button"
                  onClick={handleStartUsing}
                  className="w-full h-12 rounded-2xl [background-color:var(--color-teal-700)] bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white font-bold text-sm shadow-lg shadow-teal-500/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Mulai Gunakan Dompetku</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            /* ================= STATE 2: ERROR VERIFIKASI (FORBIDDEN / EXPIRED / INVALID) ================= */
            <div className="space-y-4">
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="h-14 w-14 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive shadow-inner">
                  {errorParam === "forbidden" ? (
                    <ShieldAlert className="h-7 w-7" />
                  ) : (
                    <AlertCircle className="h-7 w-7" />
                  )}
                </div>
                <h2 className="text-lg font-bold text-foreground tracking-tight">
                  {errorParam === "forbidden"
                    ? "Akses Verifikasi Ditolak"
                    : errorParam === "missing_token"
                    ? "Token Verifikasi Tidak Ditemukan"
                    : "Tautan Verifikasi Tidak Berlaku"}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {errorMessage ||
                    (errorParam === "forbidden"
                      ? "Permintaan verifikasi tidak dapat diproses demi keamanan (terindikasi permintaan lintas domain atau sesi keamanan kedaluwarsa). Silakan buka kembali tautan dari email kamu."
                      : "Tautan verifikasi ini sudah kedaluwarsa, salah, atau pernah digunakan sebelumnya.")}
                </p>
              </div>

              {errorParam === "forbidden" && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/5 p-3 text-left text-xs text-amber-800 dark:text-amber-300 space-y-1">
                  <span className="font-semibold block text-[11px]">Petunjuk Keamanan:</span>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Buka kembali kotak masuk email kamu dan klik tautan konfirmasi secara langsung di peramban yang sama.
                  </p>
                </div>
              )}

              {resendStatus && (
                <div
                  className={`rounded-2xl border p-3 text-xs animate-in fade-in duration-200 ${
                    resendStatus.type === "success"
                      ? "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-400"
                      : "border-destructive/30 bg-destructive/10 text-destructive"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {resendStatus.type === "success" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{resendStatus.text}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleResend} className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="resend-email" className="text-xs font-semibold text-foreground/90">
                    Kirim Ulang Tautan ke Email Kamu
                  </Label>
                  <Input
                    id="resend-email"
                    type="email"
                    placeholder="kamu@email.com"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    required
                    className="h-11 text-xs rounded-2xl bg-muted/30 focus:bg-background border-border/80 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all px-3.5"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={cooldown > 0 || resending}
                  className="w-full h-11 rounded-2xl [background-color:var(--color-teal-700)] bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white font-bold text-xs shadow-lg shadow-teal-500/25 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {resending ? (
                    <>
                      <RefreshCw className="mr-2 h-3.5 w-3.5 animate-spin" />
                      Mengirim...
                    </>
                  ) : cooldown > 0 ? (
                    `Kirim Ulang Email Verifikasi (${cooldown}d)`
                  ) : (
                    "Kirim Ulang Email Verifikasi"
                  )}
                </Button>
              </form>

              <div className="pt-2 text-center border-t border-border/50">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Kembali ke Halaman Masuk</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Security badge footer */}
        <div className="mt-5 flex items-center justify-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/50 border border-border/40 text-[10px] text-muted-foreground font-medium backdrop-blur-sm">
            <ShieldCheck className="h-3 w-3 text-emerald-500" />
            <span>Sistem Autentikasi Resmi Dompetku</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifiedPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-background text-xs text-muted-foreground">
          Memuat verifikasi...
        </div>
      }
    >
      <VerifiedContent />
    </React.Suspense>
  );
}
