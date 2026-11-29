import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

const mockExchangeCodeForSession = vi.fn();
const mockVerifyOtp = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      exchangeCodeForSession: mockExchangeCodeForSession,
      verifyOtp: mockVerifyOtp,
    },
  })),
}));

describe("Auth Confirm Route Handler", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exchanges code for session and redirects to /auth/verified on success", async () => {
    mockExchangeCodeForSession.mockResolvedValueOnce({ error: null });

    const req = new NextRequest("https://getdompetku.my.id/auth/confirm?code=test-code-123");
    const res = await GET(req);

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("test-code-123");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/auth/verified");
  });

  it("verifies OTP token_hash and redirects to safe next route", async () => {
    mockVerifyOtp.mockResolvedValueOnce({ error: null });

    const req = new NextRequest(
      "https://getdompetku.my.id/auth/confirm?token_hash=hash-abc&type=signup&next=/dompet"
    );
    const res = await GET(req);

    expect(mockVerifyOtp).toHaveBeenCalledWith({
      type: "signup",
      token_hash: "hash-abc",
    });
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/dompet");
  });

  it("prevents open redirect attacks (e.g. //evil.com)", async () => {
    mockVerifyOtp.mockResolvedValueOnce({ error: null });

    const req = new NextRequest(
      "https://getdompetku.my.id/auth/confirm?token_hash=hash-abc&type=signup&next=//attacker.com"
    );
    const res = await GET(req);

    expect(res.status).toBe(307);
    // Should fallback safely to /auth/verified
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/auth/verified");
  });

  it("handles expired or invalid token errors with redirect to error screen", async () => {
    mockVerifyOtp.mockResolvedValueOnce({
      error: { message: "Token has expired or is invalid" },
    });

    const req = new NextRequest(
      "https://getdompetku.my.id/auth/confirm?token_hash=expired-hash&type=signup"
    );
    const res = await GET(req);

    expect(res.status).toBe(307);
    const location = res.headers.get("location") || "";
    expect(location).toContain("/auth/verified?error=expired_or_invalid");
  });

  it("redirects recovery type to /keamanan password reset page on success", async () => {
    mockVerifyOtp.mockResolvedValueOnce({ error: null });

    const req = new NextRequest(
      "https://getdompetku.my.id/auth/confirm?token_hash=recovery-hash&type=recovery"
    );
    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/keamanan?notice=reset_password");
  });
});
