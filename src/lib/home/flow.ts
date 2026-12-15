import type { Transaction } from "@/lib/data/transactions";
import type { WalletBalance } from "@/lib/data/wallets";

export const isSavingsWallet = (w: Pick<WalletBalance, "goal_id" | "type">) =>
  Boolean(w.goal_id) || w.type === "tabungan";

/**
 * Masuk/keluar untuk "Total Saldo" (selected = null) atau satu dompet.
 * Satu dompet (keputusan Owner 15 Des): pindah saldo IKUT dihitung. Uang keluar dari dompet ini = keluar,
 * uang masuk ke dompet ini = masuk (transfer, setor/tarik tabungan).
 * Semua dompet: hanya pemasukan dan pengeluaran asli, karena pindah saldo antar dompet sendiri
 * akan tercatat dua kali (keluar dan masuk) dan tidak mengubah total uang.
 * Dipakai bersama oleh kartu Total Saldo dan tab arus uang supaya angkanya selalu sama.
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
    // goal_withdraw: uang masuk ke wallet_id, keluar dari to_wallet_id (tabungan).
    // transfer & goal_deposit: uang keluar dari wallet_id, masuk ke to_wallet_id.
    if (t.wallet_id === id) {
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

/**
 * Arah uang satu transaksi bagi satu dompet: "in" (masuk), "out" (keluar), atau null (tidak menyentuh dompet ini).
 * Sama persis dengan aturan flowFor untuk satu dompet (pindah saldo ikut dihitung).
 */
export function walletDirection(
  t: Pick<Transaction, "type" | "wallet_id" | "to_wallet_id">,
  walletId: string
): "in" | "out" | null {
  if (t.wallet_id === walletId) return t.type === "income" || t.type === "goal_withdraw" ? "in" : "out";
  if (t.to_wallet_id === walletId) return t.type === "goal_withdraw" ? "out" : "in";
  return null;
}
