import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST, sanitizeRedirect } from "./route";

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

  describe("Open Redirect Protection (sanitizeRedirect)", () => {
    it("allows valid relative paths", () => {
      expect(sanitizeRedirect("/dompet")).toBe("/dompet");
      expect(sanitizeRedirect("/auth/verified")).toBe("/auth/verified");
      expect(sanitizeRedirect("/keamanan?notice=reset_password")).toBe(
        "/keamanan?notice=reset_password"
      );
    });

    it("rejects protocol-relative and scheme-relative URLs", () => {
      expect(sanitizeRedirect("//attacker.com")).toBe("/auth/verified");
      expect(sanitizeRedirect("//evil.com/path")).toBe("/auth/verified");
      expect(sanitizeRedirect("/\\attacker.com")).toBe("/auth/verified");
      expect(sanitizeRedirect("/\\\\attacker.com")).toBe("/auth/verified");
    });

    it("rejects absolute external URLs and spoofed protocols", () => {
      expect(sanitizeRedirect("https://attacker.com")).toBe("/auth/verified");
      expect(sanitizeRedirect("http://evil.com")).toBe("/auth/verified");
      expect(sanitizeRedirect("javascript:alert(1)")).toBe("/auth/verified");
      expect(sanitizeRedirect("/path\\evil.com")).toBe("/auth/verified");
    });

    it("rejects control characters, newlines, and null bytes", () => {
      expect(sanitizeRedirect("/dompet\r\nSet-Cookie:bad")).toBe("/auth/verified");
      expect(sanitizeRedirect("/dompet\0evil")).toBe("/auth/verified");
    });

    it("defaults to /auth/verified when next is null or empty", () => {
      expect(sanitizeRedirect(null)).toBe("/auth/verified");
      expect(sanitizeRedirect("")).toBe("/auth/verified");
    });
  });

  describe("Email Link Scanner Protection (GET /auth/confirm)", () => {
    it("returns explicit confirmation interstitial HTML on GET without consuming token", async () => {
      const req = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=token-xyz-123&type=signup&next=/dompet"
      );
      const res = await GET(req);

      // Status 200 OK with HTML content
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");

      // Anti-scanner & anti-leakage headers
      expect(res.headers.get("referrer-policy")).toBe("no-referrer");
      expect(res.headers.get("cache-control")).toContain("no-store");
      expect(res.headers.get("x-frame-options")).toBe("DENY");

      const bodyText = await res.text();
      // Verifies verifyOtp was NOT called (bot did not burn token)
      expect(mockVerifyOtp).not.toHaveBeenCalled();

      // Form with POST action and hidden fields is rendered
      expect(bodyText).toContain('action="/auth/confirm"');
      expect(bodyText).toContain('method="POST"');
      expect(bodyText).toContain('name="token_hash" value="token-xyz-123"');
      expect(bodyText).toContain('name="type" value="signup"');
      expect(bodyText).toContain('name="next" value="/dompet"');
      expect(bodyText).toContain("Konfirmasi Email Saya");
    });

    it("renders appropriate interstitial copy for recovery, magiclink, and email_change", async () => {
      const reqRecovery = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=rec-token&type=recovery"
      );
      const resRecovery = await GET(reqRecovery);
      const recoveryHtml = await resRecovery.text();
      expect(recoveryHtml).toContain("Konfirmasi Atur Ulang Kata Sandi");
      expect(recoveryHtml).toContain("Lanjutkan ke Pengaturan Sandi");

      const reqMagic = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=magic-token&type=magiclink"
      );
      const resMagic = await GET(reqMagic);
      const magicHtml = await resMagic.text();
      expect(magicHtml).toContain("Konfirmasi Masuk Akun");
      expect(magicHtml).toContain("Masuk ke Dompetku");

      const reqEmailChange = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=ec-token&type=email_change"
      );
      const resEmailChange = await GET(reqEmailChange);
      const emailChangeHtml = await resEmailChange.text();
      expect(emailChangeHtml).toContain("Konfirmasi Perubahan Email");
      expect(emailChangeHtml).toContain("Konfirmasi Email Baru");
    });

    it("verifies directly on GET only when explicit confirm=true is present", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ error: null });

      const req = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=hash-direct&type=signup&next=/dompet&confirm=true"
      );
      const res = await GET(req);

      expect(mockVerifyOtp).toHaveBeenCalledWith({
        type: "signup",
        token_hash: "hash-direct",
      });
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe("https://www.getdompetku.my.id/dompet");
    });

    it("redirects to error screen when token_hash is missing on GET", async () => {
      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm");
      const res = await GET(req);

      expect(res.status).toBe(307);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=missing_token");
    });

    it("forwards error params from Supabase without executing verify", async () => {
      const req = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?error=access_denied&error_description=Link+expired"
      );
      const res = await GET(req);

      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(res.status).toBe(307);
      const location = res.headers.get("location") || "";
      expect(location).toContain("error=access_denied");
      expect(location).toContain("error_description=Link+expired");
    });
  });

  describe("Token Verification Action (POST /auth/confirm)", () => {
    it("verifies valid token via FormData and redirects to safe next route", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ error: null });

      const formData = new FormData();
      formData.set("token_hash", "hash-valid-123");
      formData.set("type", "signup");
      formData.set("next", "/dompet");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(mockVerifyOtp).toHaveBeenCalledWith({
        type: "signup",
        token_hash: "hash-valid-123",
      });
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe("https://www.getdompetku.my.id/dompet");
    });

    it("verifies valid token via JSON payload", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ error: null });

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          token_hash: "hash-json-456",
          type: "magiclink",
          next: "/auth/verified",
        }),
      });
      const res = await POST(req);

      expect(mockVerifyOtp).toHaveBeenCalledWith({
        type: "magiclink",
        token_hash: "hash-json-456",
      });
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe("https://www.getdompetku.my.id/auth/verified");
    });

    it("redirects recovery type to /keamanan?notice=reset_password on success", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ error: null });

      const formData = new FormData();
      formData.set("token_hash", "rec-hash");
      formData.set("type", "recovery");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(
        "https://www.getdompetku.my.id/keamanan?notice=reset_password"
      );
    });

    it("redirects email_change type to /keamanan?notice=email_changed on success", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ error: null });

      const formData = new FormData();
      formData.set("token_hash", "ec-hash");
      formData.set("type", "email_change");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(
        "https://www.getdompetku.my.id/keamanan?notice=email_changed"
      );
    });

    it("handles expired tokens safely without leaking token in error redirect", async () => {
      mockVerifyOtp.mockResolvedValueOnce({
        error: { message: "Email link is invalid or has expired" },
      });

      const formData = new FormData();
      formData.set("token_hash", "secret-expired-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=expired_or_invalid");
      // Critical check: token must NEVER be leaked in the error redirect URL
      expect(location).not.toContain("secret-expired-hash");
    });

    it("handles reused tokens safely", async () => {
      mockVerifyOtp.mockResolvedValueOnce({
        error: { message: "Token has already been used" },
      });

      const formData = new FormData();
      formData.set("token_hash", "reused-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=expired_or_invalid");
    });

    it("handles invalid or malformed tokens safely", async () => {
      mockVerifyOtp.mockResolvedValueOnce({
        error: { message: "Invalid token format" },
      });

      const formData = new FormData();
      formData.set("token_hash", "invalid-malformed-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=expired_or_invalid");
    });

    it("handles missing token_hash on POST with redirect to missing_token", async () => {
      const formData = new FormData();
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=missing_token");
    });

    it("sanitizes malicious open redirect attempts on POST", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ error: null });

      const formData = new FormData();
      formData.set("token_hash", "valid-hash");
      formData.set("type", "signup");
      formData.set("next", "//evil-attacker.com/steal");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      // Malicious next sanitized to safe fallback /auth/verified
      expect(res.headers.get("location")).toBe("https://www.getdompetku.my.id/auth/verified");
    });
  });

  describe("PKCE Code Exchange (GET /auth/confirm?code=...)", () => {
    it("exchanges valid code for session and redirects to safe next route", async () => {
      mockExchangeCodeForSession.mockResolvedValueOnce({ error: null });

      const req = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?code=pkce-code-123&next=/dompet"
      );
      const res = await GET(req);

      expect(mockExchangeCodeForSession).toHaveBeenCalledWith("pkce-code-123");
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("https://www.getdompetku.my.id/dompet");
    });

    it("handles failed code exchange with redirect to error screen", async () => {
      mockExchangeCodeForSession.mockResolvedValueOnce({
        error: { message: "Invalid grant" },
      });

      const req = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?code=bad-pkce-code"
      );
      const res = await GET(req);

      expect(res.status).toBe(307);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=expired_or_invalid");
    });
  });
});
