import { describe, expect, it } from "vitest";
import { flowFor } from "./flow";
import type { Transaction } from "@/lib/data/transactions";
import type { WalletBalance } from "@/lib/data/wallets";

const tx = (p: Partial<Transaction>) => ({ amount: 0, to_wallet_id: null, ...p }) as Transaction;
const w = (id: string) => ({ id, name: id, type: "bank", goal_id: null, balance: 0 }) as unknown as WalletBalance;

const txs = [
  tx({ type: "income", amount: 1000, wallet_id: "bca" }),
  tx({ type: "expense", amount: 200, wallet_id: "bca" }),
  tx({ type: "transfer", amount: 300, wallet_id: "bca", to_wallet_id: "gopay" }),
  tx({ type: "expense", amount: 2500, wallet_id: "bca" }), // biaya admin
];

describe("flowFor", () => {
  it("satu dompet: pindah saldo keluar ikut dihitung keluar", () => {
    const r = flowFor(txs, w("bca"));
    expect(r.masuk).toBe(1000n);
    expect(r.keluar).toBe(3000n);
  });
  it("dompet tujuan: pindah saldo masuk ikut dihitung masuk", () => {
    const r = flowFor(txs, w("gopay"));
    expect(r.masuk).toBe(300n);
    expect(r.keluar).toBe(0n);
  });
  it("semua dompet: pindah saldo tidak dihitung (tidak dobel)", () => {
    const r = flowFor(txs, null);
    expect(r.masuk).toBe(1000n);
    expect(r.keluar).toBe(2700n);
  });
});
