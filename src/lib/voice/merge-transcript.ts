const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Gabungkan potongan hasil pengenalan suara tanpa dobel.
 * Safari iPhone sering mengirim ulang kalimat lengkap sebagai hasil baru (kumulatif),
 * sehingga menyambung semua hasil membuat kalimat terbaca dua kali.
 * Aturan: potongan yang diawali isi sebelumnya MENGGANTI; potongan yang sudah ada di akhir DIABAIKAN.
 */
export function mergeTranscriptParts(parts: string[]): string {
  let acc = "";
  for (const raw of parts) {
    const t = raw.replace(/\s+/g, " ").trim();
    if (!t) continue;
    const a = norm(acc);
    const n = norm(t);
    if (!a) acc = t;
    else if (n.startsWith(a)) acc = t;
    else if (a.endsWith(n)) continue;
    else acc = `${acc} ${t}`;
  }
  return collapseDoubled(acc);
}

/** "X X" atau "XX" (kalimat sama persis diulang dua kali) menjadi "X". */
export function collapseDoubled(text: string): string {
  const t = text.trim();
  const n = norm(t);
  if (n.length < 8) return t;
  for (const sep of [" ", ""]) {
    const half = (n.length - sep.length) / 2;
    if (Number.isInteger(half) && n.slice(0, half) === n.slice(half + sep.length)) {
      return t.slice(0, Math.round((t.length - sep.length) / 2)).trim();
    }
  }
  return t;
}
