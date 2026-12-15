import type { Transaction } from "@/lib/data/transactions";
import type { WalletBalance } from "@/lib/data/wallets";

export const isSavingsWallet = (w: Pick<WalletBalance, "goal_id" | "type">) =>
  Boolean(w.goal_id) || w.type === "tabungan";

/**
 * Masuk/keluar untuk "Total Saldo" (selected = null) atau satu dompet.
 * Dompet biasa: hanya pemasukan dan pengeluaran asli (pindah saldo bukan pemasukan/pengeluaran).
 * Dompet tabungan: setoran dan penarikan ikut dihitung.
 * Dipakai bersama oleh kartu Total Saldo dan slide arus uang supaya angkanya selalu sama.
 */
export function flowFor(txs: Transaction[], selected: WalletBalance | null) {
  let masuk = 0n;
  let keluar = 0n;
  let count = 0;
  for (const t of txs) {
    const amt = BigInt(Math.round(Number(t.amount) || 0));
    if (!selected) {
      if (t.type === "income") { masuk += amt; count++; }
      else if (t.type === "expense") { keluar += amt; count++; }
      continue;
    }
    const id = selected.id;
    if (!isSavingsWallet(selected)) {
      if (t.wallet_id === id) {
        if (t.type === "income") { masuk += amt; count++; }
        else if (t.type === "expense") { keluar += amt; count++; }
      }
    } else if (t.wallet_id === id) {
      if (t.type === "income" || t.type === "goal_withdraw") masuk += amt;
      else keluar += amt;
      count++;
    } else if (t.to_wallet_id === id) {
      if (t.type === "goal_withdraw") keluar += amt;
      else masuk += amt;
      count++;
    }
  }
  return { masuk, keluar, count };
}
