import { type EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function sanitizeRedirect(next: string | null): string {
  if (!next) return "/auth/verified";
  // Cegah open redirect (contoh: //evil.com atau /\evil.com)
  if (next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")) {
    return next;
  }
  return "/auth/verified";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = (searchParams.get("type") as EmailOtpType | null) ?? "signup";
  const next = searchParams.get("next");
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  const safeNext = sanitizeRedirect(next);

  // Jika Supabase meneruskan error pada query param (misal link kedaluwarsa)
  if (errorParam) {
    const errorUrl = new URL("/auth/verified", request.url);
    errorUrl.searchParams.set("error", errorParam);
    if (errorDescription) {
      errorUrl.searchParams.set("error_description", errorDescription);
    }
    return NextResponse.redirect(errorUrl);
  }

  const supabase = await createClient();

  // Alur 1: Menggunakan PKCE code exchange
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (type === "recovery") {
        return NextResponse.redirect(new URL("/keamanan?notice=reset_password", request.url));
      }
      return NextResponse.redirect(new URL(safeNext, request.url));
    }
    const errorUrl = new URL("/auth/verified", request.url);
    errorUrl.searchParams.set("error", "expired_or_invalid");
    errorUrl.searchParams.set("error_description", error.message);
    return NextResponse.redirect(errorUrl);
  }

  // Alur 2: Menggunakan token_hash & OTP verification
  if (token_hash) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      if (type === "recovery") {
        return NextResponse.redirect(new URL("/keamanan?notice=reset_password", request.url));
      }
      return NextResponse.redirect(new URL(safeNext, request.url));
    }
    const errorUrl = new URL("/auth/verified", request.url);
    errorUrl.searchParams.set("error", "expired_or_invalid");
    errorUrl.searchParams.set("error_description", error.message);
    return NextResponse.redirect(errorUrl);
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
