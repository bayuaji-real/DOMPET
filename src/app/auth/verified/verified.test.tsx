// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import VerifiedPage from "./page";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  useSearchParams: () => mockSearchParams,
}));

const mockResend = vi.fn();
const mockSetSession = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      resend: mockResend,
      setSession: mockSetSession.mockResolvedValue({ error: null }),
    },
  }),
}));

describe("VerifiedPage Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders success screen with exact headline and CTA when no error", () => {
    render(<VerifiedPage />);

    expect(screen.getByText("Email Berhasil Diverifikasi!")).toBeTruthy();
    expect(
      screen.getByText("Akun Dompetku kamu sudah aktif. Yuk, mulai kelola keuanganmu!")
    ).toBeTruthy();

    const cta = screen.getByRole("button", { name: /Mulai Gunakan Dompetku/i });
    expect(cta).toBeTruthy();

    fireEvent.click(cta);
    expect(mockPush).toHaveBeenCalledWith("/");
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("renders error state when error query param is present", () => {
    mockSearchParams = new URLSearchParams({
      error: "expired_or_invalid",
      error_description: "Tautan verifikasi sudah kedaluwarsa.",
    });

    render(<VerifiedPage />);

    expect(screen.getByText("Tautan Verifikasi Tidak Berlaku")).toBeTruthy();
    expect(screen.getByText("Tautan verifikasi sudah kedaluwarsa.")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Kirim Ulang Email Verifikasi/i })
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: /Kembali ke Halaman Masuk/i })).toBeTruthy();
  });

  it("allows resending verification email from the error state", async () => {
    mockSearchParams = new URLSearchParams({
      error: "expired_or_invalid",
    });
    mockResend.mockResolvedValueOnce({ error: null });

    render(<VerifiedPage />);

    const emailInput = screen.getByLabelText(/Kirim Ulang Tautan ke Email Kamu/i);
    fireEvent.change(emailInput, { target: { value: "retest@dompetku.id" } });

    fireEvent.click(
      screen.getByRole("button", { name: /Kirim Ulang Email Verifikasi/i })
    );

    await waitFor(() => {
      expect(mockResend).toHaveBeenCalledWith({
        type: "signup",
        email: "retest@dompetku.id",
        options: expect.objectContaining({
          emailRedirectTo: expect.stringContaining("/auth/confirm"),
        }),
      });
      expect(
        screen.getByText(/Tautan verifikasi baru berhasil dikirim ke retest@dompetku.id/i)
      ).toBeTruthy();
    });
  });
});
