-- Potongan tetap per gajian (contoh: langganan Claude Pro yang ditagih sehari setelah gajian).
-- Uangnya tetap di dompet penerima, hanya disisihkan dari saran pembagian supaya tidak ikut ke tabungan.
-- NULL / 0 = tidak ada potongan. Tidak pernah diisi otomatis.
-- Rollback: alter table public.payday_schedule drop column fixed_deduction, drop column fixed_deduction_label;
alter table public.payday_schedule
  add column if not exists fixed_deduction bigint
    check (fixed_deduction is null or (fixed_deduction >= 0 and fixed_deduction <= 100000000000)),
  add column if not exists fixed_deduction_label text
    check (fixed_deduction_label is null or char_length(fixed_deduction_label) <= 60);
