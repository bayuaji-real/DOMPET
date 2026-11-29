import { test, expect } from "@playwright/test";
import http from "node:http";
import type { AddressInfo } from "node:net";

test.describe("Real Browser Auth Confirmation & CSRF Hardening", () => {
  let attackerServer: http.Server;
  let attackerPort: number;

  test.beforeAll(async () => {
    // Start attacker server simulating evil cross-origin site with random available port
    attackerServer = http.createServer((req, res) => {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(`<!DOCTYPE html>
<html>
<body>
  <h1>Attacker CSRF Page</h1>
  <form id="malicious-form" method="POST" action="http://localhost:3000/auth/confirm">
    <input type="hidden" name="token_hash" value="stolen-hash-xyz" />
    <input type="hidden" name="type" value="signup" />
    <button id="attack-btn" type="submit">Submit Cross-Site Attack</button>
  </form>
</body>
</html>`);
    });

    await new Promise<void>((resolve) => {
      attackerServer.listen(0, () => {
        attackerPort = (attackerServer.address() as AddressInfo).port;
        resolve();
      });
    });
  });

  test.afterAll(async () => {
    await new Promise<void>((resolve) => {
      attackerServer.close(() => resolve());
    });
  });

  test("1. Email scanner GET request renders interstitial without consuming token", async ({ page }) => {
    const response = await page.goto(
      "/auth/confirm?token_hash=scanner-test-token-123&type=signup&next=/auth/verified"
    );

    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-type"]).toContain("text/html");
    expect(response?.headers()["referrer-policy"]).toBe("strict-origin");
    expect(response?.headers()["cache-control"]).toContain("no-store");

    // Interstitial UI is rendered with button and notice
    await expect(page.locator("h1")).toContainText("Konfirmasi Email");
    await expect(page.locator("#submit-btn")).toBeVisible();
    await expect(page.locator(".security-notice")).toContainText("Dilindungi dari pemindaian otomatis");

    // Form has strict-origin meta and hidden csrf token
    const referrerMeta = await page.getAttribute("meta[name='referrer']", "content");
    expect(referrerMeta).toBe("strict-origin");

    const csrfInput = await page.locator("input[name='csrf_token']").inputValue();
    expect(csrfInput).toBeTruthy();
    expect(csrfInput.length).toBeGreaterThan(10);
  });

  test("2. Real browser signup confirmation POST succeeds without false CSRF rejection", async ({ page, context }) => {
    await page.goto(
      "/auth/confirm?token_hash=valid-browser-token-123&type=signup&next=/auth/verified"
    );

    // Verify browser received the CSRF nonce cookie
    const cookies = await context.cookies();
    const csrfCookie = cookies.find((c) => c.name === "dompet_confirm_csrf");
    expect(csrfCookie).toBeTruthy();
    expect(csrfCookie?.value).toBeTruthy();

    const formCsrf = await page.locator("input[name='csrf_token']").inputValue();
    expect(formCsrf).toBe(csrfCookie?.value);

    // Click confirmation button in real browser
    const [postResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes("/auth/confirm") && res.request().method() === "POST"),
      page.click("#submit-btn"),
    ]);

    // Critical assertion: POST must NOT be rejected as forbidden (false positive CSRF)
    const redirectLocation = postResponse.headers()["location"] || "";
    expect(postResponse.status()).toBe(303);
    expect(redirectLocation).not.toContain("error=forbidden");
    expect(redirectLocation).not.toContain("Permintaan+lintas+domain");

    // Follow redirect to verified screen and verify UI
    await page.waitForURL(/\/auth\/verified/);
    await expect(page.locator("h1")).toContainText("Dompetku");
  });

  test("3. Password recovery interstitial renders and routes properly", async ({ page }) => {
    await page.goto(
      "/auth/confirm?token_hash=recovery-browser-token&type=recovery"
    );

    await expect(page.locator("h1")).toContainText("Atur Ulang Kata Sandi");
    await expect(page.locator("#submit-btn")).toContainText("Lanjutkan ke Pengaturan Sandi");

    const [postResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes("/auth/confirm") && res.request().method() === "POST"),
      page.click("#submit-btn"),
    ]);

    const redirectLocation = postResponse.headers()["location"] || "";
    expect(postResponse.status()).toBe(303);
    expect(redirectLocation).not.toContain("error=forbidden");
  });

  test("4. Magic link interstitial renders and routes properly", async ({ page }) => {
    await page.goto(
      "/auth/confirm?token_hash=magiclink-browser-token&type=magiclink&next=/dompet"
    );

    await expect(page.locator("h1")).toContainText("Konfirmasi Masuk Akun");
    await expect(page.locator("#submit-btn")).toContainText("Masuk ke Dompetku");

    const [postResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes("/auth/confirm") && res.request().method() === "POST"),
      page.click("#submit-btn"),
    ]);

    const redirectLocation = postResponse.headers()["location"] || "";
    expect(postResponse.status()).toBe(303);
    expect(redirectLocation).not.toContain("error=forbidden");
  });

  test("5. Email change interstitial renders and routes properly", async ({ page }) => {
    await page.goto(
      "/auth/confirm?token_hash=emailchange-browser-token&type=email_change"
    );

    await expect(page.locator("h1")).toContainText("Konfirmasi Perubahan Email");
    await expect(page.locator("#submit-btn")).toContainText("Konfirmasi Email Baru");

    const [postResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes("/auth/confirm") && res.request().method() === "POST"),
      page.click("#submit-btn"),
    ]);

    const redirectLocation = postResponse.headers()["location"] || "";
    expect(postResponse.status()).toBe(303);
    expect(redirectLocation).not.toContain("error=forbidden");
  });

  test("6. Cross-origin CSRF attack is strictly rejected and shows Akses Ditolak UI", async ({ page }) => {
    // Navigate to attacker site on dynamic port
    await page.goto(`http://localhost:${attackerPort}/`);

    const [attackResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes("/auth/confirm") && res.request().method() === "POST"),
      page.click("#attack-btn"),
    ]);

    // Strictly rejected with error=forbidden
    const redirectLocation = attackResponse.headers()["location"] || "";
    expect(attackResponse.status()).toBe(303);
    expect(redirectLocation).toContain("error=forbidden");

    // Land on /auth/verified with forbidden error UI
    await page.waitForURL(/\/auth\/verified\?error=forbidden/);
    await expect(page.locator("h2")).toContainText("Akses Verifikasi Ditolak");
    await expect(page.locator("body")).toContainText("Petunjuk Keamanan");
    await expect(page.locator("body")).toContainText("tidak diizinkan");
  });

  test("7. Expired or invalid token shows Tautan Verifikasi Tidak Berlaku UI", async ({ page }) => {
    await page.goto("/auth/verified?error=expired_or_invalid&error_description=Token+has+expired");

    await expect(page.locator("h2")).toContainText("Tautan Verifikasi Tidak Berlaku");
    await expect(page.locator("#resend-email")).toBeVisible();
    await expect(page.locator("button[type='submit']")).toContainText("Kirim Ulang Email Verifikasi");
  });
});
