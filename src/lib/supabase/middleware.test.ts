import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { updateSession } from "./middleware";

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    },
  })),
}));

describe("Middleware Redirects", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "dummy-key",
      NODE_ENV: "production",
    };
  });

  it("redirects unauthenticated visitors from root '/' directly to '/landing'", async () => {
    const req = new NextRequest("https://getdompetku.my.id/");
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/landing");
  });

  it("sends unauthenticated visitors opening the installed app ('/?source=pwa') to '/login', not the landing page", async () => {
    const req = new NextRequest("https://getdompetku.my.id/?source=pwa");
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/login");
  });

  it("redirects '/login/landing' directly to '/landing' to prevent 404s", async () => {
    const req = new NextRequest("https://getdompetku.my.id/login/landing");
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/landing");
  });

  it("redirects unauthenticated visitors attempting internal routes like '/dompet' to '/login'", async () => {
    const req = new NextRequest("https://getdompetku.my.id/dompet");
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://getdompetku.my.id/login");
  });

  it("allows access to public landing page without redirect", async () => {
    const req = new NextRequest("https://getdompetku.my.id/landing");
    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("allows access to login page without redirect", async () => {
    const req = new NextRequest("https://getdompetku.my.id/login");
    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("allows access to auth verification routes without redirect to login", async () => {
    const req = new NextRequest("https://getdompetku.my.id/auth/confirm?token_hash=abc123xyz");
    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();

    const reqVerified = new NextRequest("https://getdompetku.my.id/auth/verified");
    const resVerified = await updateSession(reqVerified);

    expect(resVerified.status).toBe(200);
    expect(resVerified.headers.get("location")).toBeNull();
  });
});
