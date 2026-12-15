import { describe, expect, it } from "vitest";
import { collapseDoubled, mergeTranscriptParts } from "./merge-transcript";

const S = "Nasi Padang 13.000 batagor 5000 spiral cincin 2500 dan beli adaptor charger 200.000";

describe("mergeTranscriptParts", () => {
  it("kasus iPhone: kalimat lengkap dikirim ulang tanpa spasi tidak jadi dobel", () => {
    expect(mergeTranscriptParts([S, S])).toBe(S);
    expect(collapseDoubled(S + S)).toBe(S);
  });
  it("hasil kumulatif menggantikan potongan sebelumnya", () => {
    expect(mergeTranscriptParts(["Nasi Padang", "Nasi Padang 13.000", S])).toBe(S);
  });
  it("potongan berbeda tetap disambung (Android)", () => {
    expect(mergeTranscriptParts(["kopi 18rb", "parkir 5000"])).toBe("kopi 18rb parkir 5000");
  });
  it("potongan yang sudah ada di akhir diabaikan", () => {
    expect(mergeTranscriptParts(["kopi 18rb parkir 5000", "parkir 5000"])).toBe("kopi 18rb parkir 5000");
  });
});
