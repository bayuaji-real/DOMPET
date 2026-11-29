// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import InvestasiPage from "./(main)/investasi/page";
import CicilanUtangPage from "./(main)/cicilan-utang/page";
import { getSavingsGoals } from "@/lib/data/goals";
import { getWallets } from "@/lib/data/wallets";
import { getPaydaySchedules } from "@/lib/data/payday";
import { getRecurringTransactions } from "@/lib/data/recurring";
import { getBudgets } from "@/lib/data/budgets";

// Mock entitlement
vi.mock("@/hooks/use-entitlement", () => ({
  useEntitlement: () => ({
    ent: { plan: "pro", source: "paid", ai_limit: 1000, ai_used: 0 },
    loading: false,
    can: () => true,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/investasi",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Global Clean Slate: New Account Data Audit", () => {
  afterEach(() => cleanup());

  describe("Kalkulator Investasi (/investasi)", () => {
    it("dimulai dalam keadaan bersih tanpa angka default dan menampilkan empty state", () => {
      render(<InvestasiPage />);
      // Input uang awal dan bulanan harus kosong (placeholder)
      const initialInput = screen.getByLabelText("Uang awal") as HTMLInputElement;
      const monthlyInput = screen.getByLabelText("Setoran tiap bulan") as HTMLInputElement;
      const returnInput = screen.getByLabelText("Return per tahun") as HTMLInputElement;
      const yearsInput = screen.getByLabelText("Lama tahun") as HTMLInputElement;

      expect(initialInput.value).toBe("");
      expect(monthlyInput.value).toBe("");
      expect(returnInput.value).toBe("");
      expect(yearsInput.value).toBe("");

      // Tidak ada hasil kalkulasi sebelum user mengisi data
      expect(screen.queryByText("Perkiraan nilai akhir")).toBeNull();
      expect(screen.getByText("Isi simulasi investasimu untuk melihat perkiraan hasilnya.")).toBeTruthy();
    });

    it("menampilkan hasil kalkulasi hanya setelah user mengisi data", async () => {
      const u = userEvent.setup();
      render(<InvestasiPage />);

      await u.type(screen.getByLabelText("Setoran tiap bulan"), "500000");
      await u.type(screen.getByLabelText("Return per tahun"), "6");
      await u.type(screen.getByLabelText("Lama tahun"), "5");

      expect(await screen.findByText("Perkiraan nilai akhir")).toBeTruthy();
      expect(screen.getByText("Total setoran")).toBeTruthy();
      expect(screen.getByText("Selisih")).toBeTruthy();
    });
  });

  describe("Kalkulator Cicilan & Utang (/cicilan-utang)", () => {
    it("dimulai dalam keadaan bersih tanpa angka default dan menampilkan empty state", () => {
      render(<CicilanUtangPage />);

      const priceInput = screen.getByLabelText("Harga barang") as HTMLInputElement;
      const tenorInput = screen.getByLabelText("Tenor bulan") as HTMLInputElement;
      const flatInput = screen.getByLabelText("Bunga flat per tahun") as HTMLInputElement;
      const feeInput = screen.getByLabelText("Biaya paylater per bulan") as HTMLInputElement;

      expect(priceInput.value).toBe("");
      expect(tenorInput.value).toBe("");
      expect(flatInput.value).toBe("");
      expect(feeInput.value).toBe("");

      // Tidak ada kartu perbandingan sebelum user mengisi data
      expect(screen.queryByText("Cicilan bunga flat")).toBeNull();
      expect(screen.getByText("Isi harga barang dan tenor dulu untuk melihat simulasi.")).toBeTruthy();
    });
  });
});
