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

describe("Auth Confirm Route Handler — Hardened Security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Open Redirect Protection (sanitizeRedirect)", () => {
    it("allows valid relative paths", () => {
      expect(sanitizeRedirect("/dompet")).toBe("/dompet");
      expect(sanitizeRedirect("/auth/verified")).toBe("/auth/verified");
      expect(sanitizeRedirect("/keamanan?notice=reset_password#password")).toBe(
        "/keamanan?notice=reset_password#password"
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

  describe("Strict GET Handling — No Token Consumption on GET", () => {
    it("returns confirmation interstitial HTML and NEVER executes verifyOtp on GET (even if confirm=true)", async () => {
      const reqWithConfirm = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=token-xyz-123&type=signup&next=/dompet&confirm=true"
      );
      const res = await GET(reqWithConfirm);

      // Status 200 OK with HTML content
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");

      // Critical check: verifyOtp was NEVER called on GET (no bypass allowed)
      expect(mockVerifyOtp).not.toHaveBeenCalled();

      // Anti-scanner & anti-leakage headers (strict-origin prevents Origin: null while stripping token_hash from Referer)
      expect(res.headers.get("referrer-policy")).toBe("strict-origin");
      expect(res.headers.get("cache-control")).toContain("no-store");
      expect(res.headers.get("x-frame-options")).toBe("DENY");

      // Verify browser-bound CSRF nonce cookie is issued
      const setCookie = res.headers.get("set-cookie") || "";
      expect(setCookie).toContain("dompet_confirm_csrf=");

      const bodyText = await res.text();
      // Form with POST action and hidden fields is rendered
      expect(bodyText).toContain('action="/auth/confirm"');
      expect(bodyText).toContain('method="POST"');
      expect(bodyText).toContain('name="token_hash" value="token-xyz-123"');
      expect(bodyText).toContain('name="type" value="signup"');
      expect(bodyText).toContain('name="next" value="/dompet"');
      expect(bodyText).toContain('name="csrf_token"');
      expect(bodyText).toContain("Konfirmasi Email Saya");
    });

    it("redirects apex domain getdompetku.my.id to canonical www.getdompetku.my.id with 308", async () => {
      const req = new NextRequest(
        "https://getdompetku.my.id/auth/confirm?token_hash=token-apex-123&type=signup"
      );
      const res = await GET(req);

      expect(res.status).toBe(308);
      expect(res.headers.get("location")).toBe(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=token-apex-123&type=signup"
      );
      expect(mockVerifyOtp).not.toHaveBeenCalled();
    });

    it("rejects malformed token_hash format on GET with error redirect", async () => {
      const req = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?token_hash=bad%20token%20with%20spaces&type=signup"
      );
      const res = await GET(req);

      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(res.status).toBe(307);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=expired_or_invalid");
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

  describe("Same-Origin POST Protection & CSRF Prevention", () => {
    it("rejects cross-site POST requests via sec-fetch-site header", async () => {
      const formData = new FormData();
      formData.set("token_hash", "valid-token-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: {
          "sec-fetch-site": "cross-site",
          "origin": "https://attacker.com",
        },
        body: formData,
      });

      const res = await POST(req);
      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toContain("error=forbidden");
    });

    it("rejects unauthorized external origin in POST request", async () => {
      const formData = new FormData();
      formData.set("token_hash", "valid-token-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: {
          origin: "https://evil-site.com",
        },
        body: formData,
      });

      const res = await POST(req);
      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toContain("error=forbidden");
    });

    it("rejects Origin: 'null' strictly without false bypass", async () => {
      const formData = new FormData();
      formData.set("token_hash", "valid-token-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: {
          origin: "null",
        },
        body: formData,
      });

      const res = await POST(req);
      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toContain("error=forbidden");
    });

    it("rejects mismatched CSRF nonce between cookie and body", async () => {
      const formData = new FormData();
      formData.set("token_hash", "valid-token-hash");
      formData.set("type", "signup");
      formData.set("csrf_token", "fake-token");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: {
          origin: "https://www.getdompetku.my.id",
          "sec-fetch-site": "same-origin",
          cookie: "dompet_confirm_csrf=real-token",
        },
        body: formData,
      });

      const res = await POST(req);
      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toContain("error=forbidden");
    });

    it("accepts legitimate same-origin POST requests with matching CSRF nonce", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ data: { user: { id: "u1" } }, error: null });

      const csrfToken = "valid-csrf-token-123";
      const formData = new FormData();
      formData.set("token_hash", "valid-token-hash");
      formData.set("type", "signup");
      formData.set("next", "/dompet");
      formData.set("csrf_token", csrfToken);

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: {
          origin: "https://www.getdompetku.my.id",
          "sec-fetch-site": "same-origin",
          cookie: `dompet_confirm_csrf=${csrfToken}`,
        },
        body: formData,
      });

      const res = await POST(req);
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        type: "signup",
        token_hash: "valid-token-hash",
      });
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe("https://www.getdompetku.my.id/dompet");
    });
  });

  describe("Password Recovery & Interface Routing", () => {
    it("redirects recovery type directly to password reset interface (#password) on POST success", async () => {
      mockVerifyOtp.mockResolvedValueOnce({ data: { user: { id: "u1" } }, error: null });

      const formData = new FormData();
      formData.set("token_hash", "recovery-token-hash");
      formData.set("type", "recovery");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: { origin: "https://www.getdompetku.my.id" },
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(
        "https://www.getdompetku.my.id/keamanan?notice=reset_password#password"
      );
    });

    it("redirects recovery PKCE code exchange to password reset interface (#password)", async () => {
      mockExchangeCodeForSession.mockResolvedValueOnce({
        data: { user: { id: "u1" } },
        error: null,
      });

      const req = new NextRequest(
        "https://www.getdompetku.my.id/auth/confirm?code=pkce-rec-code&type=recovery"
      );
      const res = await GET(req);

      expect(mockExchangeCodeForSession).toHaveBeenCalledWith("pkce-rec-code");
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(
        "https://www.getdompetku.my.id/keamanan?notice=reset_password#password"
      );
    });
  });

  describe("Supabase Secure Email Change Handling", () => {
    it("redirects to email_change_pending when user still has pending new_email (first confirmation)", async () => {
      mockVerifyOtp.mockResolvedValueOnce({
        data: {
          user: {
            id: "u1",
            email: "old@example.com",
            new_email: "new@example.com",
          },
        },
        error: null,
      });

      const formData = new FormData();
      formData.set("token_hash", "email-change-hash-1");
      formData.set("type", "email_change");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: { origin: "https://www.getdompetku.my.id" },
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      // Must NOT claim email_changed when new_email is still pending!
      expect(res.headers.get("location")).toBe(
        "https://www.getdompetku.my.id/keamanan?notice=email_change_pending"
      );
    });

    it("redirects to email_changed when email change is fully confirmed (new_email cleared)", async () => {
      mockVerifyOtp.mockResolvedValueOnce({
        data: {
          user: {
            id: "u1",
            email: "new@example.com",
            new_email: null,
          },
        },
        error: null,
      });

      const formData = new FormData();
      formData.set("token_hash", "email-change-hash-2");
      formData.set("type", "email_change");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: { origin: "https://www.getdompetku.my.id" },
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(
        "https://www.getdompetku.my.id/keamanan?notice=email_changed"
      );
    });
  });

  describe("Token Leakage Audit & Error Resilience", () => {
    it("handles expired tokens safely without leaking token in error redirect", async () => {
      mockVerifyOtp.mockResolvedValueOnce({
        data: null,
        error: { message: "Email link is invalid or has expired" },
      });

      const formData = new FormData();
      formData.set("token_hash", "super-secret-token-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: { origin: "https://www.getdompetku.my.id" },
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=expired_or_invalid");
      // Critical check: token must NEVER be leaked in the error redirect URL
      expect(location).not.toContain("super-secret-token-hash");
    });

    it("handles reused tokens safely", async () => {
      mockVerifyOtp.mockResolvedValueOnce({
        data: null,
        error: { message: "Token has already been used" },
      });

      const formData = new FormData();
      formData.set("token_hash", "reused-token-hash");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: { origin: "https://www.getdompetku.my.id" },
        body: formData,
      });
      const res = await POST(req);

      expect(res.status).toBe(303);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=expired_or_invalid");
    });

    it("handles invalid format tokens safely on POST", async () => {
      const formData = new FormData();
      formData.set("token_hash", "invalid format with spaces");
      formData.set("type", "signup");

      const req = new NextRequest("https://www.getdompetku.my.id/auth/confirm", {
        method: "POST",
        headers: { origin: "https://www.getdompetku.my.id" },
        body: formData,
      });
      const res = await POST(req);

      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(res.status).toBe(303);
      const location = res.headers.get("location") || "";
      expect(location).toContain("/auth/verified?error=missing_token");
    });
  });
});
