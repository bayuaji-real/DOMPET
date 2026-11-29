// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { CheckEmailCard } from "./check-email-card";

describe("CheckEmailCard Component", () => {
  afterEach(() => {
    cleanup();
  });
  it("renders the verification instructions and registered email", () => {
    render(
      <CheckEmailCard
        email="budi@example.com"
        onBackToLogin={vi.fn()}
        onResend={vi.fn().mockResolvedValue({ ok: true })}
        initialCooldown={0}
      />
    );

    expect(screen.getByText("Cek Email Kamu!")).toBeTruthy();
    expect(screen.getByText("Kami sudah mengirimkan tautan verifikasi ke alamat email kamu.")).toBeTruthy();
    expect(screen.getByText("budi@example.com")).toBeTruthy();
    expect(screen.getByText(/Verifikasi Email Saya/)).toBeTruthy();
    expect(screen.getByText(/Tidak menemukan email\? Cek folder Spam atau Promosi/)).toBeTruthy();
  });

  it("shows Buka Gmail button for @gmail.com addresses", () => {
    render(
      <CheckEmailCard
        email="budi@gmail.com"
        onBackToLogin={vi.fn()}
        onResend={vi.fn().mockResolvedValue({ ok: true })}
        initialCooldown={0}
      />
    );

    const gmailBtn = screen.getByRole("link", { name: /Buka Gmail/i });
    expect(gmailBtn).toBeTruthy();
    expect(gmailBtn.getAttribute("href")).toContain("mail.google.com");
  });

  it("does not show Buka Gmail button for non-Gmail addresses", () => {
    render(
      <CheckEmailCard
        email="budi@yahoo.com"
        onBackToLogin={vi.fn()}
        onResend={vi.fn().mockResolvedValue({ ok: true })}
        initialCooldown={0}
      />
    );

    expect(screen.queryByRole("link", { name: /Buka Gmail/i })).toBeNull();
  });

  it("disables resend button during cooldown", () => {
    render(
      <CheckEmailCard
        email="budi@example.com"
        onBackToLogin={vi.fn()}
        onResend={vi.fn().mockResolvedValue({ ok: true })}
        initialCooldown={45}
      />
    );

    const btn = screen.getByRole("button", { name: /Kirim Ulang Email Verifikasi \(45d\)/i });
    expect(btn).toBeTruthy();
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });

  it("handles resend error without claiming success", async () => {
    const onResend = vi.fn().mockResolvedValue({ ok: false, error: "Batas pengiriman terlampaui. Coba lagi 1 menit lagi." });

    render(
      <CheckEmailCard
        email="budi@example.com"
        onBackToLogin={vi.fn()}
        onResend={onResend}
        initialCooldown={0}
      />
    );

    const btn = screen.getByRole("button", { name: /Kirim Ulang Email Verifikasi/i });
    expect((btn as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(btn);

    await waitFor(() => {
      expect(screen.getByText("Batas pengiriman terlampaui. Coba lagi 1 menit lagi.")).toBeTruthy();
    });
    expect(screen.queryByText("Tautan verifikasi baru berhasil dikirim")).toBeNull();
  });

  it("handles resend success and enters new cooldown", async () => {
    const onResend = vi.fn().mockResolvedValue({ ok: true });

    render(
      <CheckEmailCard
        email="budi@example.com"
        onBackToLogin={vi.fn()}
        onResend={onResend}
        initialCooldown={0}
      />
    );

    const btn = screen.getByRole("button", { name: /Kirim Ulang Email Verifikasi/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(screen.getByText("Tautan verifikasi baru berhasil dikirim ke email kamu.")).toBeTruthy();
    });
  });

  it("triggers onBackToLogin and onChangeEmail callbacks", () => {
    const onBack = vi.fn();
    const onChange = vi.fn();

    render(
      <CheckEmailCard
        email="budi@example.com"
        onBackToLogin={onBack}
        onChangeEmail={onChange}
        onResend={vi.fn().mockResolvedValue({ ok: true })}
        initialCooldown={0}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Ganti" }));
    expect(onChange).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Kembali ke Halaman Masuk"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
