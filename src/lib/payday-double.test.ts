import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ actual: null as number | null, trx: [] as { type: string }[], failIncome: false }));

vi.mock("@/lib/supabase/client", () => ({
  isSupabaseConfigured: () => true,
  createClient: () => ({
    from: () => ({
      update: (v: { actual_amount: number | null }) => ({
        eq: () => ({
          is: () => ({
            select: async () => {
              if (db.actual !== null) return { data: [], error: null };
              db.actual = v.actual_amount;
              return { data: [{ id: "s1" }], error: null };
            },
          }),
          then: (ok: (r: unknown) => void) => {
            db.actual = v.actual_amount;
            ok({ error: null });
          },
        }),
      }),
    }),
  }),
}));
vi.mock("@/lib/data/transactions", () => ({
  createTransaction: async (t: { type: string }) => {
    if (db.failIncome) throw new Error("jaringan");
    db.trx.push(t);
    return t;
  },
}));

import { PAYDAY_ALREADY_RECORDED, processPaydayAllocation } from "@/lib/data/payday";

const run = () =>
  processPaydayAllocation({
    scheduleId: "s1", walletId: "w1", actualAmount: 2_220_000, livingCost: 400_000, freeAmount: 0,
    allocations: [{ goalId: "g1", goalName: "Lamaran", amount: 1_400_000 }],
  });

describe("gajian tidak boleh tercatat dua kali", () => {
  beforeEach(() => { db.actual = null; db.trx = []; db.failIncome = false; });

  it("percobaan kedua ditolak tanpa transaksi baru", async () => {
    await run();
    await expect(run()).rejects.toThrow(PAYDAY_ALREADY_RECORDED);
    expect(db.trx).toHaveLength(2);
  });

  it("dua tekan bersamaan hanya mencatat satu", async () => {
    await Promise.allSettled([run(), run()]);
    expect(db.trx.filter((t) => t.type === "income")).toHaveLength(1);
  });

  it("kalau pemasukan gagal, gajian bisa dicoba lagi", async () => {
    db.failIncome = true;
    await expect(run()).rejects.toThrow("jaringan");
    db.failIncome = false;
    await run();
    expect(db.trx).toHaveLength(2);
  });
});
