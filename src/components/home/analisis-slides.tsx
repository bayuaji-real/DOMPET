"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, CalendarRange, PieChart as PieIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { todayJakarta } from "@/lib/data/sample-mode";
import { flowFor } from "@/lib/home/flow";
import type { Transaction } from "@/lib/data/transactions";
import type { WalletBalance } from "@/lib/data/wallets";

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const TABS = [
  { id: "hari", label: "Hari ini", icon: CalendarDays },
  { id: "bulan", label: "Bulan ini", icon: CalendarRange },
  { id: "analisis", label: "Analisis", icon: PieIcon },
] as const;

interface AnalisisSlidesProps {
  /** Dompet terpilih di kartu Total Saldo. null = semua dompet. */
  wallet: WalletBalance | null;
  /** Transaksi bulan ini (semua dompet). */
  monthTxs: Transaction[];
  /** Format angka sesuai mode sembunyikan saldo. */
  display: (amount: bigint | number) => string;
  /** Isi slide ketiga: analisis lengkap (atau kartu terkunci untuk Basic). */
  children: React.ReactNode;
}

function FlowSlide({
  title,
  subtitle,
  masuk,
  keluar,
  count,
  display,
  extra,
}: {
  title: string;
  subtitle: string;
  masuk: bigint;
  keluar: bigint;
  count: number;
  display: (amount: bigint | number) => string;
  extra?: React.ReactNode;
}) {
  const selisih = masuk - keluar;
  return (
    <section className="space-y-3 rounded-3xl border border-border/70 bg-card p-4 shadow-sm">
      <div>
        <h3 className="text-sm font-extrabold leading-tight text-foreground">{title}</h3>
        <p className="text-[11px] text-muted-foreground">{subtitle}</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            <ArrowDownLeft className="h-3.5 w-3.5" /> Masuk
          </div>
          <p className="mt-1 truncate text-base font-extrabold text-emerald-600 dark:text-emerald-400">{display(masuk)}</p>
        </div>
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            <ArrowUpRight className="h-3.5 w-3.5" /> Keluar
          </div>
          <p className="mt-1 truncate text-base font-extrabold text-rose-600 dark:text-rose-400">{display(keluar)}</p>
        </div>
      </div>
      <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-muted/30 px-3 py-2.5">
        <span className="text-xs font-semibold text-muted-foreground">Selisih</span>
        <span
          className={cn(
            "text-sm font-extrabold",
            selisih >= 0n ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
          )}
        >
          {selisih >= 0n ? "+" : "-"}
          {display(selisih >= 0n ? selisih : -selisih)}
        </span>
      </div>
      {extra}
      <p className="text-[11px] text-muted-foreground">
        {count > 0 ? `${count} transaksi tercatat.` : "Belum ada transaksi."} Pindah saldo antar dompet tidak dihitung.
      </p>
    </section>
  );
}

/**
 * Tiga slide yang bisa digeser: arus uang hari ini, bulan ini, dan analisis lengkap.
 * Semua mengikuti dompet yang dipilih di kartu Total Saldo.
 */
export function AnalisisSlides({ wallet, monthTxs, display, children }: AnalisisSlidesProps) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);
  // Tanggal Jakarta sama di server dan browser, jadi aman dihitung saat render pertama.
  const [today] = React.useState<string | null>(() => todayJakarta());
  const slideRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const [height, setHeight] = React.useState<number | undefined>(undefined);

  // Tinggi area slide mengikuti slide yang sedang tampil, supaya slide pendek tidak menyisakan ruang kosong.
  React.useEffect(() => {
    const el = slideRefs.current[active];
    if (!el) return;
    const update = () => setHeight(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);

  const todayTxs = React.useMemo(
    () => (today ? monthTxs.filter((t) => String(t.date ?? "").slice(0, 10) === today) : []),
    [monthTxs, today]
  );
  const hari = React.useMemo(() => flowFor(todayTxs, wallet), [todayTxs, wallet]);
  const bulan = React.useMemo(() => flowFor(monthTxs, wallet), [monthTxs, wallet]);

  const scope = wallet ? wallet.name : "Semua dompet";
  const dayNum = today ? Number(today.slice(8, 10)) : 1;
  const monthName = today ? BULAN[Number(today.slice(5, 7)) - 1] : "";
  const rataKeluar = dayNum > 0 ? bulan.keluar / BigInt(dayNum) : 0n;

  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(Math.max(0, Math.min(TABS.length - 1, i)));
  };

  const goTo = (i: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setActive(i);
  };

  return (
    <div className="space-y-2.5">
      <div role="tablist" aria-label="Ringkasan arus uang" className="flex gap-1.5 rounded-2xl border border-border/70 bg-card p-1">
        {TABS.map((t, i) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active === i}
              onClick={() => goTo(i)}
              className={cn(
                "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all active:scale-95",
                active === i
                  ? "bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-sm"
                  : "text-muted-foreground hover:bg-muted/50"
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      <div
        ref={scrollerRef}
        onScroll={onScroll}
        style={{ height }}
        className="flex transition-[height] duration-200 snap-x snap-mandatory items-start overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div ref={(el) => { slideRefs.current[0] = el; }} className="w-full shrink-0 snap-center snap-always" role="tabpanel" aria-label="Hari ini">
          <FlowSlide
            title="Arus Uang Hari Ini"
            subtitle={`${today ? `${dayNum} ${monthName}` : "Hari ini"} · ${scope}`}
            masuk={hari.masuk}
            keluar={hari.keluar}
            count={hari.count}
            display={display}
          />
        </div>
        <div ref={(el) => { slideRefs.current[1] = el; }} className="w-full shrink-0 snap-center snap-always" role="tabpanel" aria-label="Bulan ini">
          <FlowSlide
            title="Arus Uang Bulan Ini"
            subtitle={`${monthName || "Bulan ini"} · ${scope}`}
            masuk={bulan.masuk}
            keluar={bulan.keluar}
            count={bulan.count}
            display={display}
            extra={
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="text-muted-foreground">Rata-rata keluar per hari</span>
                <span className="font-bold text-foreground">{display(rataKeluar)}</span>
              </div>
            }
          />
        </div>
        <div ref={(el) => { slideRefs.current[2] = el; }} className="w-full shrink-0 snap-center snap-always" role="tabpanel" aria-label="Analisis lengkap">
          {children}
        </div>
      </div>

      <div className="flex justify-center gap-1.5" aria-hidden>
        {TABS.map((t, i) => (
          <span
            key={t.id}
            className={cn("h-1.5 rounded-full transition-all", active === i ? "w-5 bg-teal-500" : "w-1.5 bg-muted-foreground/30")}
          />
        ))}
      </div>
    </div>
  );
}
