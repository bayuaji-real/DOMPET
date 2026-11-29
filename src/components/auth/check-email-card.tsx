"use client";

import * as React from "react";
import { Mail, RefreshCw, ArrowLeft, ExternalLink, AlertCircle, CheckCircle2, AlertTriangle, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CheckEmailCardProps {
  email: string;
  onBackToLogin: () => void;
  onChangeEmail?: () => void;
  onResend: () => Promise<{ ok: boolean; error?: string }>;
  initialCooldown?: number;
}

export function CheckEmailCard({
  email,
  onBackToLogin,
  onChangeEmail,
  onResend,
  initialCooldown = 60,
}: CheckEmailCardProps) {
  const [cooldown, setCooldown] = React.useState(initialCooldown);
  const [resending, setResending] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const isGmail =
    email.toLowerCase().endsWith("@gmail.com") ||
    email.toLowerCase().endsWith("@googlemail.com");

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setResending(true);

    try {
      const result = await onResend();
      if (!result.ok) {
        setErrorMsg(result.error || "Gagal mengirim ulang email verifikasi. Silakan coba lagi.");
      } else {
        setSuccessMsg("Tautan verifikasi baru berhasil dikirim ke email kamu.");
        setCooldown(60);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat mengirim ulang.";
      setErrorMsg(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="rounded-3xl border border-white/20 dark:border-white/10 bg-card/85 dark:bg-card/70 backdrop-blur-2xl shadow-2xl shadow-teal-950/20 p-5 sm:p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
      {/* Icon & Title */}
      <div className="flex flex-col items-center text-center space-y-2">
        <div className="h-14 w-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400 shadow-inner">
          <Mail className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Cek Email Kamu!
        </h2>
        <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
          Kami sudah mengirimkan tautan verifikasi ke alamat email kamu.
        </p>
      </div>

      {/* Highlighted Email Address Box */}
      <div className="rounded-2xl border border-border/80 bg-muted/40 p-3 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
            Alamat Email Terdaftar
          </p>
          <p className="text-xs font-bold text-foreground truncate" title={email}>
            {email}
          </p>
        </div>
        {onChangeEmail && (
          <button
            type="button"
            onClick={onChangeEmail}
            className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors p-1.5 rounded-lg hover:bg-teal-500/10 cursor-pointer"
            title="Ganti Alamat Email"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Ganti</span>
          </button>
        )}
      </div>

      {/* Instructions */}
      <div className="rounded-2xl bg-teal-500/5 border border-teal-500/15 p-3.5 text-xs text-foreground/90 space-y-1 leading-relaxed">
        <p className="font-semibold text-teal-800 dark:text-teal-300">
          Langkah aktivasi:
        </p>
        <p className="text-muted-foreground text-[11px] leading-relaxed">
          Buka email dari <strong className="text-foreground font-medium">Dompetku</strong>, lalu klik <strong className="text-teal-700 dark:text-teal-300 font-semibold">“Verifikasi Email Saya”</strong> untuk mengaktifkan akunmu.
        </p>
      </div>

      {/* Status Messages */}
      {errorMsg && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive animate-in fade-in duration-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="rounded-2xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs text-teal-700 dark:text-teal-400 animate-in fade-in duration-200">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2.5 pt-1">
        {isGmail && (
          <a
            href="https://mail.google.com/mail/u/0/#search/from%3Anoreply%40getdompetku.my.id+OR+Dompetku"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 flex items-center justify-center gap-2 rounded-2xl [background-color:var(--color-teal-700)] bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white font-bold text-xs shadow-lg shadow-teal-500/25 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>Buka Gmail</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={cooldown > 0 || resending}
          onClick={handleResend}
          className="w-full h-11 rounded-2xl border-border/80 bg-background/50 hover:bg-muted/60 text-xs font-semibold cursor-pointer transition-all"
        >
          {resending ? (
            <>
              <RefreshCw className="mr-2 h-3.5 w-3.5 animate-spin" />
              Mengirim ulang...
            </>
          ) : cooldown > 0 ? (
            `Kirim Ulang Email Verifikasi (${cooldown}d)`
          ) : (
            <>
              <RefreshCw className="mr-2 h-3.5 w-3.5" />
              Kirim Ulang Email Verifikasi
            </>
          )}
        </Button>

        {onChangeEmail && (
          <button
            type="button"
            onClick={onChangeEmail}
            className="w-full py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            Ganti Alamat Email
          </button>
        )}

        <button
          type="button"
          onClick={onBackToLogin}
          className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Halaman Masuk</span>
        </button>
      </div>

      {/* Spam / Promotions Reminder */}
      <div className="pt-2 border-t border-border/50 text-center">
        <div className="inline-flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span>Tidak menemukan email? Cek folder Spam atau Promosi.</span>
        </div>
      </div>
    </div>
  );
}
