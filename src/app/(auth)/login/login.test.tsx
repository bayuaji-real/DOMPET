// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import LoginPage from "./page";

const mockSignUp = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockResetPasswordForEmail = vi.fn();
const mockResend = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signUp: mockSignUp,
      signInWithPassword: mockSignInWithPassword,
      resetPasswordForEmail: mockResetPasswordForEmail,
      resend: mockResend,
    },
  }),
}));

const mockPush = vi.fn();
const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/pwa-install", () => ({
  usePwaInstall: () => ({
    isInstalled: false,
    isIOS: false,
    showModal: false,
    setShowModal: vi.fn(),
    promptInstall: vi.fn(),
  }),
}));

describe("LoginPage Auth Flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://dompetku.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
  });

  afterEach(() => {
    cleanup();
  });

  it("switches to registration mode and displays validation", async () => {
    render(<LoginPage />);

    fireEvent.click(screen.getByRole("button", { name: /Buat Akun/i }));
    expect(screen.getByText("Mulai Akun Baru")).toBeTruthy();
    expect(screen.getByLabelText(/Konfirmasi Kata Sandi/i)).toBeTruthy();
  });

  it("transitions to CheckEmailCard when registration needs email confirmation", async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: { id: "user-123", email: "baru@gmail.com" }, session: null },
      error: null,
    });

    render(<LoginPage />);

    // Switch to register
    fireEvent.click(screen.getByRole("button", { name: /Buat Akun/i }));

    fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: "baru@gmail.com" } });
    fireEvent.change(screen.getByLabelText(/^Kata Sandi/i), { target: { value: "password123" } });
    fireEvent.change(screen.getByLabelText(/Konfirmasi Kata Sandi/i), { target: { value: "password123" } });

    fireEvent.click(screen.getByRole("button", { name: /Daftar Akun Baru/i }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: "baru@gmail.com",
        password: "password123",
        options: expect.objectContaining({
          emailRedirectTo: expect.stringContaining("/auth/confirm"),
        }),
      });
      // Verification screen appears
      expect(screen.getByText("Cek Email Kamu!")).toBeTruthy();
      expect(screen.getByText("baru@gmail.com")).toBeTruthy();
      expect(screen.getByRole("link", { name: /Buka Gmail/i })).toBeTruthy();
    });
  });

  it("allows switching to forgot password mode and requesting reset link", async () => {
    mockResetPasswordForEmail.mockResolvedValueOnce({ error: null });

    render(<LoginPage />);

    fireEvent.click(screen.getByText("Lupa kata sandi?"));
    expect(screen.getByText("Atur Ulang Kata Sandi")).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Alamat Email/i), { target: { value: "pemilik@dompetku.id" } });
    fireEvent.click(screen.getByRole("button", { name: /Kirim Tautan Atur Ulang/i }));

    await waitFor(() => {
      expect(mockResetPasswordForEmail).toHaveBeenCalledWith(
        "pemilik@dompetku.id",
        expect.objectContaining({
          redirectTo: expect.stringContaining("/auth/confirm"),
        })
      );
      expect(screen.getByText(/Tautan atur ulang kata sandi berhasil dikirim/i)).toBeTruthy();
    });
  });
});
