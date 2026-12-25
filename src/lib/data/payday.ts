import { createClient, isSupabaseConfigured } from "../supabase/client";
import type { Database } from "@/types/database";
import { createTransaction } from "./transactions";
import { USE_SAMPLE_DATA, todayJakarta } from "./sample-mode";

export type PaydaySchedule = Database["public"]["Tables"]["payday_schedule"]["Row"];

export const SAMPLE_PAYDAY_SCHEDULES: PaydaySchedule[] = [
  {
    id: "pd-sample-1",
    user_id: "demo-user",
    date: "2026-11-20", // Hari ini dalam simulasi kalender app
    expected_amount: 8500000,
    actual_amount: null,
    note: "Gaji Bulanan November",
    created_at: "2026-11-01T00:00:00Z",
  },
  {
    id: "pd-sample-2",
    user_id: "demo-user",
    date: "2026-12-25",
    expected_amount: 8500000,
    actual_amount: null,
    note: "Gaji Bulanan Desember + Bonus Akhir Tahun",
    created_at: "2026-11-01T00:00:00Z",
  },
];

/**
 * Mengambil jadwal gajian mendatang
 */
export async function getPaydaySchedules(limit = 3): Promise<PaydaySchedule[]> {
  if (!isSupabaseConfigured()) {
    return USE_SAMPLE_DATA ? SAMPLE_PAYDAY_SCHEDULES : [];
  }

  const supabase = createClient();
  const todayStr = todayJakarta();

  try {
    const { data, error } = await supabase
      .from("payday_schedule")
      .select("*")
      .gte("date", todayStr)
      .order("date", { ascending: true })
      .limit(limit);

    if (!error && data && data.length > 0) {
      return data;
    }

    if (!error && data && data.length === 0) {
      // Coba ambil semua jadwal yang ada untuk user
      const fallbackRes = await supabase
        .from("payday_schedule")
        .select("*")
        .order("date", { ascending: true })
        .limit(limit);

      if (!fallbackRes.error && fallbackRes.data) {
        return fallbackRes.data;
      }
    }
    return [];
  } catch (err) {
    console.warn("Gagal fetch payday_schedule dari DB:", err);
    return [];
  }
}

/**
 * Cek apakah ada jadwal gajian untuk hari ini
 * Mendukung tanggal simulasi (default: 2026-11-20)
 */
export async function getTodayPaydaySchedule(simulatedDate = todayJakarta()): Promise<PaydaySchedule | null> {
  const schedules = await getPaydaySchedules(10);
  const found = schedules.find((s) => s.date === simulatedDate);
  if (found) return found;

  // Cek tanggal kalender sistem pengguna jika tidak cocok simulasi
  const realToday = todayJakarta();
  const foundReal = schedules.find((s) => s.date === realToday);
  if (foundReal) return foundReal;

  return null;
}

export interface PaydayAllocationItem {
  goalId: string;
  goalName: string;
  amount: number;
  storageWalletId?: string | null;
}

export interface ProcessPaydayParams {
  scheduleId?: string;
  walletId: string;
  actualAmount: number;
  livingCost: number;
  allocations: PaydayAllocationItem[];
  freeAmount: number;
  date?: string;
}

export const PAYDAY_ALREADY_RECORDED = "Gajian ini sudah dicatat, jadi tidak dicatat dua kali.";

/**
 * Eksekusi pembagian gaji:
 * 1. Tandai actual_amount di payday_schedule (ditolak kalau gajian ini sudah pernah dicatat)
 * 2. Catat pemasukan gaji ke dompet sumber (source='payday')
 * 3. Catat setoran ke tiap target tabungan (source='payday')
 */
export async function processPaydayAllocation(params: ProcessPaydayParams) {
  const todayDate = params.date || todayJakarta();
  const supabase = createClient();

  const scheduleId =
    params.scheduleId && !params.scheduleId.startsWith("pd-sample-") ? params.scheduleId : null;

  // 1. Tandai jadwal "sudah diterima" DULU, hanya kalau belum ditandai. Satu gajian cuma bisa
  // dicatat sekali, walau tombol ditekan lagi setelah app dibuka ulang atau dari perangkat lain.
  if (scheduleId) {
    const { data: claimed, error: claimError } = await supabase
      .from("payday_schedule")
      .update({ actual_amount: params.actualAmount })
      .eq("id", scheduleId)
      .is("actual_amount", null)
      .select("id");
    if (claimError) throw new Error("Gagal memproses gajian. Coba lagi ya!");
    if (!claimed || claimed.length === 0) throw new Error(PAYDAY_ALREADY_RECORDED);
  }

  // 2. Catat Pemasukan Gaji (kalau gagal, buka lagi tandanya supaya bisa dicoba ulang)
  let incomeTrx;
  try {
    incomeTrx = await createTransaction({
      type: "income",
      amount: params.actualAmount,
      wallet_id: params.walletId,
      note: "Gaji Bulanan Masuk",
      source: "payday",
      date: todayDate,
    });
  } catch (err) {
    if (scheduleId) {
      await supabase.from("payday_schedule").update({ actual_amount: null }).eq("id", scheduleId);
    }
    throw err;
  }

  // 3. Catat Setoran ke Tiap Tabungan
  const depositResults = [];
  for (const alloc of params.allocations) {
    if (alloc.amount > 0) {
      try {
        const depositTrx = await createTransaction({
          type: "goal_deposit",
          amount: alloc.amount,
          wallet_id: params.walletId,
          to_wallet_id: alloc.storageWalletId || null,
          goal_id: alloc.goalId,
          note: `Setor gajian ke ${alloc.goalName}`,
          source: "payday",
          date: todayDate,
        });
        depositResults.push(depositTrx);
      } catch (err) {
        console.error(`Gagal membuat setoran untuk goal ${alloc.goalName}:`, err);
      }
    }
  }

  // Dispatch event agar halaman Beranda, Transaksi & Tabungan langsung ter-refresh
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("transaction_created"));
    window.dispatchEvent(new CustomEvent("goal_updated"));
    window.dispatchEvent(new CustomEvent("payday_completed"));
  }

  return {
    incomeTrx,
    depositResults,
    totalAllocated: params.allocations.reduce((sum, a) => sum + a.amount, 0),
    livingCost: params.livingCost,
    freeAmount: params.freeAmount,
  };
}

export async function createPaydaySchedule(
  schedule: Omit<Database["public"]["Tables"]["payday_schedule"]["Insert"], "user_id">
): Promise<PaydaySchedule | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("payday_schedule")
    .insert(schedule)
    .select()
    .single();

  if (error) {
    console.error("Gagal membuat jadwal gajian:", error);
    throw error;
  }

  return data;
}
