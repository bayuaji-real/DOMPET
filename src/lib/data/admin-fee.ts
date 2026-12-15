import { todayJakarta } from "@/lib/data/sample-mode";
import { createCategory, getCategories } from "@/lib/data/categories";
import { createTransaction, createTransactions, type Transaction } from "@/lib/data/transactions";

export const ADMIN_FEE_CATEGORY = "Biaya Admin";

/** Cari kategori pengeluaran "Biaya Admin" milik pengguna; buat kalau belum ada. */
export async function ensureAdminFeeCategoryId(): Promise<string | null> {
  const cats = await getCategories("expense");
  const found = cats.find((c) => c.name.trim().toLowerCase() === ADMIN_FEE_CATEGORY.toLowerCase());
  if (found) return found.id;
  try {
    const created = await createCategory({
      name: ADMIN_FEE_CATEGORY,
      type: "expense",
      icon: "🧾",
      color: "#64748b",
      sort_order: 99,
    });
    return created?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Pindah saldo antar dompet, dengan biaya admin opsional.
 * Biaya admin (> 0) dicatat sebagai PENGELUARAN terpisah dari dompet asal, kategori "Biaya Admin",
 * disimpan dalam satu kali insert bersama transfernya supaya tidak tercatat setengah.
 */
export async function createTransferWithFee(input: {
  amount: number;
  fee?: number;
  fromWalletId: string;
  toWalletId: string;
  note: string;
  date?: string;
  source?: "manual";
}): Promise<Transaction[]> {
  const date = input.date || todayJakarta();
  const fee = Math.max(0, Math.round(input.fee || 0));
  const transfer = {
    type: "transfer" as const,
    amount: input.amount,
    wallet_id: input.fromWalletId,
    to_wallet_id: input.toWalletId,
    category_id: null,
    note: input.note,
    date,
    source: input.source ?? "manual",
  };
  if (fee <= 0) {
    const t = await createTransaction(transfer);
    return t ? [t] : [];
  }
  const categoryId = await ensureAdminFeeCategoryId();
  return createTransactions([
    transfer,
    {
      type: "expense" as const,
      amount: fee,
      wallet_id: input.fromWalletId,
      to_wallet_id: null,
      category_id: categoryId,
      note: `Biaya admin: ${input.note}`,
      date,
      source: input.source ?? "manual",
    },
  ]);
}
