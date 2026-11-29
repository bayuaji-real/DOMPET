import { type EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VALID_OTP_TYPES: ReadonlySet<EmailOtpType> = new Set([
  "signup",
  "recovery",
  "magiclink",
  "email_change",
  "invite",
  "email",
]);

function validateOtpType(rawType: string | null): EmailOtpType {
  if (!rawType) return "signup";
  const trimmed = rawType.trim().toLowerCase();
  if (VALID_OTP_TYPES.has(trimmed as EmailOtpType)) {
    return trimmed as EmailOtpType;
  }
  return "signup";
}

function isValidTokenHash(tokenHash: string | null): boolean {
  if (!tokenHash || typeof tokenHash !== "string") return false;
  const trimmed = tokenHash.trim();
  // Valid token hashes: alphanumeric, hyphen, underscore, length 6-256
  return /^[A-Za-z0-9_-]{6,256}$/.test(trimmed);
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function sanitizeRedirect(next: string | null): string {
  if (!next) return "/auth/verified";
  // Cegah kontrol karakter, newlines, dan null bytes
  if (/[\r\n\0]/.test(next)) return "/auth/verified";
  // Harus diawali dengan satu '/' dan tidak boleh diikuti '/' atau '\'
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || next.includes("\\")) {
    return "/auth/verified";
  }
  // Cegah open redirect berbasis URL protocol spoofing
  try {
    const dummyBase = "https://www.getdompetku.my.id";
    const parsed = new URL(next, dummyBase);
    if (parsed.origin !== dummyBase) {
      return "/auth/verified";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/auth/verified";
  }
}

export function isTrustedOrigin(originUrl: URL, request: NextRequest): boolean {
  // Production canonical origins
  if (
    originUrl.origin === "https://www.getdompetku.my.id" ||
    originUrl.origin === "https://getdompetku.my.id"
  ) {
    return true;
  }

  // Preview deployments on Vercel
  if (originUrl.protocol === "https:" && originUrl.hostname.endsWith(".vercel.app")) {
    return true;
  }

  // Development environment: origin host:port MUST match request host:port
  const hostHeader =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.host;

  if (hostHeader && originUrl.host === hostHeader) {
    return true;
  }

  return false;
}

export interface SameOriginCheckResult {
  ok: boolean;
  reason?: string;
  description?: string;
}

export function isSameOriginPost(
  request: NextRequest,
  csrfCookie?: string,
  submittedCsrf?: string | null
): SameOriginCheckResult {
  const secFetchSite = request.headers.get("sec-fetch-site");
  // 1. Tolak tegas jika teridentifikasi lintas domain (cross-site)
  if (secFetchSite === "cross-site") {
    return {
      ok: false,
      reason: "cross_site_fetch",
      description: "Permintaan lintas domain (cross-site) tidak diizinkan.",
    };
  }

  // 2. Periksa Origin header jika ada
  const originHeader = request.headers.get("origin");
  if (originHeader) {
    // Larang tegas origin null (misal dari sandbox/file/data URI ilegal)
    if (originHeader === "null") {
      return {
        ok: false,
        reason: "null_origin",
        description: "Nilai origin 'null' tidak diizinkan.",
      };
    }
    try {
      const originUrl = new URL(originHeader);
      if (!isTrustedOrigin(originUrl, request)) {
        return {
          ok: false,
          reason: "disallowed_origin",
          description: "Domain asal permintaan tidak diizinkan.",
        };
      }
    } catch {
      return {
        ok: false,
        reason: "invalid_origin",
        description: "Format origin tidak valid.",
      };
    }
  }

  // 3. Periksa Referer header jika ada
  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    try {
      const refererUrl = new URL(refererHeader);
      if (!isTrustedOrigin(refererUrl, request)) {
        return {
          ok: false,
          reason: "disallowed_referer",
          description: "Domain perujuk permintaan tidak diizinkan.",
        };
      }
    } catch {
      return {
        ok: false,
        reason: "invalid_referer",
        description: "Format referer tidak valid.",
      };
    }
  }

  // 4. Validasi browser-bound CSRF nonce bila ada
  if (csrfCookie || submittedCsrf) {
    if (!csrfCookie || !submittedCsrf || csrfCookie !== submittedCsrf) {
      return {
        ok: false,
        reason: "csrf_mismatch",
        description: "Sesi konfirmasi tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman.",
      };
    }
  } else {
    // Jika tidak ada CSRF cookie / token, wajib memiliki Origin atau Referer tepercaya
    if (!originHeader && !refererHeader) {
      return {
        ok: false,
        reason: "missing_origin_and_csrf",
        description: "Permintaan tidak memiliki informasi origin atau sesi keamanan yang valid.",
      };
    }
  }

  return { ok: true };
}

function getFlowDetails(type: EmailOtpType): { title: string; description: string; cta: string } {
  switch (type) {
    case "recovery":
      return {
        title: "Konfirmasi Atur Ulang Kata Sandi",
        description: "Tekan tombol di bawah untuk melanjutkan pengaturan kata sandi baru akun Dompetku kamu.",
        cta: "Lanjutkan ke Pengaturan Sandi",
      };
    case "magiclink":
      return {
        title: "Konfirmasi Masuk Akun",
        description: "Tekan tombol di bawah untuk langsung masuk ke akun Dompetku kamu tanpa kata sandi.",
        cta: "Masuk ke Dompetku",
      };
    case "email_change":
      return {
        title: "Konfirmasi Perubahan Email",
        description: "Tekan tombol di bawah untuk mengonfirmasi bahwa ini adalah alamat email baru akunmu.",
        cta: "Konfirmasi Email Baru",
      };
    case "invite":
      return {
        title: "Terima Undangan Dompetku",
        description: "Tekan tombol di bawah untuk menerima undangan dan bergabung ke Dompetku.",
        cta: "Terima Undangan & Mulai",
      };
    case "signup":
    default:
      return {
        title: "Konfirmasi Email Akun Dompetku",
        description: "Tekan tombol di bawah untuk menyelesaikan verifikasi dan mengaktifkan akun Dompetku kamu.",
        cta: "Konfirmasi Email Saya",
      };
  }
}

function renderInterstitialHtml(
  tokenHash: string,
  type: EmailOtpType,
  safeNext: string,
  csrfToken: string
): string {
  const details = getFlowDetails(type);
  const escapedToken = escapeHtml(tokenHash);
  const escapedType = escapeHtml(type);
  const escapedNext = escapeHtml(safeNext);
  const escapedCsrf = escapeHtml(csrfToken);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="strict-origin" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <meta http-equiv="Cache-Control" content="no-store, no-cache, must-revalidate" />
  <title>${escapeHtml(details.title)} — Dompetku</title>
  <style>
    :root {
      --bg: #F0F4F5;
      --card-bg: #FFFFFF;
      --card-border: #E2E8F0;
      --text-main: #172B27;
      --text-muted: #52625F;
      --primary: #008A78;
      --primary-hover: #007364;
      --shadow: rgba(23, 43, 39, 0.08);
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0C1513;
        --card-bg: #14221F;
        --card-border: #233732;
        --text-main: #F0FDF4;
        --text-muted: #9BB0AA;
        --primary: #10B981;
        --primary-hover: #059669;
        --shadow: rgba(0, 0, 0, 0.4);
      }
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--bg);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      padding: 24px 16px;
      color: var(--text-main);
    }
    .card {
      width: 100%;
      max-width: 420px;
      background-color: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 24px;
      padding: 32px 28px;
      box-shadow: 0 12px 36px var(--shadow);
      text-align: center;
    }
    .logo-container {
      margin-bottom: 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 72px;
      height: 72px;
      border-radius: 20px;
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(0, 138, 120, 0.25));
    }
    .logo-icon {
      width: 40px;
      height: 40px;
      color: var(--primary);
    }
    h1 {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.3px;
      margin-bottom: 10px;
      line-height: 1.3;
    }
    p {
      font-size: 13px;
      line-height: 1.5;
      color: var(--text-muted);
      margin-bottom: 24px;
    }
    .submit-btn {
      width: 100%;
      height: 48px;
      background-color: var(--primary);
      color: #FFFFFF;
      border: none;
      border-radius: 14px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background-color 0.15s ease, transform 0.05s ease;
      box-shadow: 0 4px 14px rgba(0, 138, 120, 0.25);
    }
    .submit-btn:hover {
      background-color: var(--primary-hover);
    }
    .submit-btn:active {
      transform: scale(0.98);
    }
    .security-notice {
      margin-top: 24px;
      padding-top: 18px;
      border-top: 1px solid var(--card-border);
      font-size: 11px;
      line-height: 1.4;
      color: var(--text-muted);
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo-container">
      <svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    </div>
    <h1>${escapeHtml(details.title)}</h1>
    <p>${escapeHtml(details.description)}</p>
    <form method="POST" action="/auth/confirm" id="confirm-form">
      <input type="hidden" name="token_hash" value="${escapedToken}" />
      <input type="hidden" name="type" value="${escapedType}" />
      <input type="hidden" name="next" value="${escapedNext}" />
      <input type="hidden" name="csrf_token" value="${escapedCsrf}" />
      <button type="submit" class="submit-btn" id="submit-btn">
        <span id="btn-text">${escapeHtml(details.cta)}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      </button>
    </form>
    <div class="security-notice">
      Dilindungi dari pemindaian otomatis tautan email.<br />
      Sistem Otentikasi Resmi Dompetku.
    </div>
  </div>
  <script>
    (function() {
      var form = document.getElementById('confirm-form');
      var btn = document.getElementById('submit-btn');
      var text = document.getElementById('btn-text');
      if (form && btn) {
        form.addEventListener('submit', function() {
          btn.style.opacity = '0.75';
          btn.style.pointerEvents = 'none';
          if (text) { text.textContent = 'Memverifikasi...'; }
        });
      }
    })();
  </script>
</body>
</html>`;
}

async function handleVerification(
  tokenHash: string,
  type: EmailOtpType,
  safeNext: string,
  requestUrl: string
): Promise<NextResponse> {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.verifyOtp({
    type,
    token_hash: tokenHash,
  });

  let response: NextResponse;

  if (!error) {
    if (type === "recovery") {
      // Mengarahkan langsung ke antarmuka atur ulang kata sandi di /keamanan#password
      response = NextResponse.redirect(new URL("/keamanan?notice=reset_password#password", requestUrl), 303);
    } else if (type === "email_change") {
      // Mempertahankan perilaku Supabase Secure Email Change:
      // Jika data.user?.new_email masih ada, berarti masih menunggu konfirmasi dari alamat email satunya
      if (data?.user?.new_email) {
        response = NextResponse.redirect(new URL("/keamanan?notice=email_change_pending", requestUrl), 303);
      } else {
        response = NextResponse.redirect(new URL("/keamanan?notice=email_changed", requestUrl), 303);
      }
    } else {
      response = NextResponse.redirect(new URL(safeNext, requestUrl), 303);
    }
  } else {
    // Tangani kegagalan verifikasi (kedaluwarsa, tidak valid, atau sudah dipakai) tanpa membocorkan token
    const errorUrl = new URL("/auth/verified", requestUrl);
    errorUrl.searchParams.set("error", "expired_or_invalid");
    errorUrl.searchParams.set("error_description", error.message);
    response = NextResponse.redirect(errorUrl, 303);
  }

  // Bersihkan cookie CSRF setelah verifikasi diproses untuk mencegah pemakaian ulang
  response.cookies.delete("dompet_confirm_csrf");
  return response;
}

export async function GET(request: NextRequest) {
  // Pastikan request selalu berada pada canonical origin (redirect 308 jika masuk lewat apex domain)
  if (request.nextUrl.hostname === "getdompetku.my.id") {
    const canonicalUrl = new URL(request.url);
    canonicalUrl.hostname = "www.getdompetku.my.id";
    canonicalUrl.protocol = "https:";
    return NextResponse.redirect(canonicalUrl, 308);
  }

  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type = validateOtpType(rawType);
  const next = searchParams.get("next");
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  const safeNext = sanitizeRedirect(next);

  // Jika Supabase meneruskan error pada query param (misal link kedaluwarsa dari penyedia)
  if (errorParam) {
    const errorUrl = new URL("/auth/verified", request.url);
    errorUrl.searchParams.set("error", errorParam);
    if (errorDescription) {
      errorUrl.searchParams.set("error_description", errorDescription);
    }
    return NextResponse.redirect(errorUrl);
  }

  // Alur 1: Menggunakan PKCE code exchange (OAuth callback & backward compatibility)
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (type === "recovery") {
        return NextResponse.redirect(new URL("/keamanan?notice=reset_password#password", request.url));
      }
      if (type === "email_change") {
        if (data?.user?.new_email) {
          return NextResponse.redirect(new URL("/keamanan?notice=email_change_pending", request.url));
        }
        return NextResponse.redirect(new URL("/keamanan?notice=email_changed", request.url));
      }
      return NextResponse.redirect(new URL(safeNext, request.url));
    }
    const errorUrl = new URL("/auth/verified", request.url);
    errorUrl.searchParams.set("error", "expired_or_invalid");
    errorUrl.searchParams.set("error_description", error.message);
    return NextResponse.redirect(errorUrl);
  }

  // Alur 2: Menggunakan token_hash
  // MANDAT KEAMANAN KETAT:
  // Permintaan GET yang memuat token_hash HANYA merender layar konfirmasi (interstitial).
  // Tidak ada bypass confirm=true pada GET. Hanya aksi POST eksplisit yang boleh mengeksekusi verifyOtp.
  if (token_hash) {
    if (!isValidTokenHash(token_hash)) {
      const errorUrl = new URL("/auth/verified", request.url);
      errorUrl.searchParams.set("error", "expired_or_invalid");
      errorUrl.searchParams.set("error_description", "Format token tidak valid.");
      return NextResponse.redirect(errorUrl);
    }

    // Buat CSRF nonce unik browser-bound untuk memvalidasi submission POST
    const csrfToken = crypto.randomUUID();
    const html = renderInterstitialHtml(token_hash, type, safeNext, csrfToken);

    const response = new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Referrer-Policy": "strict-origin",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "Pragma": "no-cache",
        "Expires": "0",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
      },
    });

    response.cookies.set("dompet_confirm_csrf", csrfToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" || request.nextUrl.protocol === "https:",
      sameSite: "lax",
      path: "/auth",
      maxAge: 600, // 10 menit
    });

    return response;
  }

  // Jika tidak ada kode atau token_hash yang valid
  const fallbackUrl = new URL("/auth/verified", request.url);
  fallbackUrl.searchParams.set("error", "missing_token");
  fallbackUrl.searchParams.set(
    "error_description",
    "Tautan verifikasi tidak memiliki token atau sudah tidak valid."
  );
  return NextResponse.redirect(fallbackUrl);
}

export async function POST(request: NextRequest) {
  let token_hash: string | null = null;
  let rawType: string | null = null;
  let next: string | null = null;
  let csrf_token: string | null = null;

  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
    try {
      const formData = await request.formData();
      token_hash = formData.get("token_hash") as string | null;
      rawType = formData.get("type") as string | null;
      next = formData.get("next") as string | null;
      csrf_token = formData.get("csrf_token") as string | null;
    } catch {
      // Fallback ke search params jika parsing formData gagal
    }
  } else if (contentType.includes("application/json")) {
    try {
      const json = await request.json();
      token_hash = json.token_hash ?? null;
      rawType = json.type ?? null;
      next = json.next ?? null;
      csrf_token = json.csrf_token ?? null;
    } catch {
      // Fallback ke search params jika JSON invalid
    }
  }

  // Fallback membaca dari searchParams bila body tidak terkirim
  if (!token_hash) {
    const { searchParams } = new URL(request.url);
    token_hash = searchParams.get("token_hash");
    rawType = rawType || searchParams.get("type");
    next = next || searchParams.get("next");
    csrf_token = csrf_token || searchParams.get("csrf_token");
  }

  // Proteksi Same-Origin dan validasi CSRF nonce browser-bound
  const csrfCookie = request.cookies.get("dompet_confirm_csrf")?.value;
  const sameOriginCheck = isSameOriginPost(request, csrfCookie, csrf_token);

  if (!sameOriginCheck.ok) {
    const errorUrl = new URL("/auth/verified", request.url);
    errorUrl.searchParams.set("error", "forbidden");
    errorUrl.searchParams.set(
      "error_description",
      sameOriginCheck.description || "Permintaan lintas domain (cross-site) tidak diizinkan."
    );
    const response = NextResponse.redirect(errorUrl, 303);
    response.cookies.delete("dompet_confirm_csrf");
    return response;
  }

  const type = validateOtpType(rawType);
  const safeNext = sanitizeRedirect(next);

  if (!isValidTokenHash(token_hash)) {
    const fallbackUrl = new URL("/auth/verified", request.url);
    fallbackUrl.searchParams.set("error", "missing_token");
    fallbackUrl.searchParams.set(
      "error_description",
      "Tautan verifikasi tidak memiliki token atau sudah tidak valid."
    );
    return NextResponse.redirect(fallbackUrl, 303);
  }

  return await handleVerification(token_hash!, type, safeNext, request.url);
}
