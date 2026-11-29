import { describe, it, expect } from "vitest";
import {
  ALL_EMAIL_TEMPLATES,
  buildDompetkuEmailHtml,
  CANONICAL_ORIGIN,
  CANONICAL_LOGO_URL,
  signupConfirmationTemplate,
  resetPasswordTemplate,
  magicLinkTemplate,
  changeEmailTemplate,
  reauthenticationTemplate,
  inviteUserTemplate,
  securityAlertTemplate,
} from "./templates";

describe("Dompetku Email Design System", () => {
  it("includes all 7 required authentication email templates", () => {
    expect(ALL_EMAIL_TEMPLATES.length).toBe(7);
    const ids = ALL_EMAIL_TEMPLATES.map((t) => t.id);
    expect(ids).toContain("confirm-signup");
    expect(ids).toContain("reset-password");
    expect(ids).toContain("magic-link");
    expect(ids).toContain("change-email");
    expect(ids).toContain("reauthentication");
    expect(ids).toContain("invite-user");
    expect(ids).toContain("security-alert");
  });

  it("applies the brand color scheme and canonical design tokens to all templates", () => {
    for (const tmpl of ALL_EMAIL_TEMPLATES) {
      const html = buildDompetkuEmailHtml(tmpl);

      // Background color #F0F4F5
      expect(html).toContain("background-color: #F0F4F5");
      // Container color #FFFFFF and max-width 560px
      expect(html).toContain("background-color: #FFFFFF");
      expect(html).toContain("max-width: 560px");
      // Accent color #008A78
      expect(html).toContain("#008A78");
      // Heading color #172B27
      expect(html).toContain("#172B27");
      // Body text color #52625F
      expect(html).toContain("#52625F");

      // Footer info & canonical origin
      expect(html).toContain(CANONICAL_ORIGIN);
      expect(html).toContain("getdompetku.my.id");
      expect(html).toContain("Dompetku");
      // Outlook compatibility tags
      expect(html).toContain("<!--[if mso]>");
      // No scripts or external fonts
      expect(html).not.toContain("<script");
      expect(html).not.toContain("fonts.googleapis.com");
      // No Supabase default ConfirmationURL (ensures domain alignment with sending domain)
      expect(html).not.toContain("{{ .ConfirmationURL }}");

      if (tmpl.imageFree) {
        // Image-free deliverability mode: absolutely no <img>, svg, or base64
        expect(html).not.toContain("<img");
        expect(html).not.toContain("<svg");
        expect(html).not.toContain("data:image");
        // Premium typography wordmark "Dompetku."
        expect(html).toContain("Dompetku.");
      } else {
        expect(html).toContain(`src="${CANONICAL_LOGO_URL}"`);
        expect(html).toContain('alt="Dompetku"');
      }
    }
  });

  it("renders Signup Confirmation email in image-free mode with canonical TokenHash link and Outlook VML", () => {
    const html = buildDompetkuEmailHtml(signupConfirmationTemplate);
    expect(signupConfirmationTemplate.subject).toBe("Verifikasi Email Akun Dompetku Kamu");
    expect(signupConfirmationTemplate.preheader).toBe(
      "Satu langkah lagi untuk mulai mengelola keuanganmu bersama Dompetku."
    );
    expect(html).toContain("Selamat Datang di Dompetku!");
    expect(html).toContain("Satu langkah lagi untuk mulai mengelola keuanganmu");
    expect(html).toContain("Verifikasi Email Saya");
    expect(html).toContain(
      "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/auth/verified"
    );
    // Verifies Outlook VML button points to canonical first-party URL
    expect(html).toContain(
      '<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/auth/verified"'
    );
    expect(html).toContain("Jika kamu tidak merasa mendaftar akun Dompetku");
    expect(html).toContain("Tim Dompetku");

    // Strictly image-free assertions
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<svg");
    expect(html).not.toContain("base64");
    expect(html).toContain("Dompetku.");
    expect(html).toContain("#008A78");
  });

  it("renders Reset Password email with canonical TokenHash link and type=recovery", () => {
    const html = buildDompetkuEmailHtml(resetPasswordTemplate);
    expect(resetPasswordTemplate.subject).toBe("Atur Ulang Kata Sandi Akun Dompetku");
    expect(html).toContain("Atur Ulang Kata Sandi");
    expect(html).toContain(
      "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/keamanan?notice=reset_password"
    );
    expect(html).toContain("Jika kamu tidak meminta pengaturan ulang kata sandi");
  });

  it("renders Magic Link email with canonical TokenHash link and type=magiclink", () => {
    const html = buildDompetkuEmailHtml(magicLinkTemplate);
    expect(html).toContain("Masuk Cepat ke Dompetku");
    expect(html).toContain(
      "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink&next=/dompet"
    );
    expect(html).toContain("Tautan ini hanya berlaku untuk satu kali pemakaian");
  });

  it("renders Change Email template with {{ .NewEmail }} and type=email_change", () => {
    const html = buildDompetkuEmailHtml(changeEmailTemplate);
    expect(html).toContain("{{ .NewEmail }}");
    expect(html).toContain(
      "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/keamanan?notice=email_changed"
    );
    expect(html).toContain("Konfirmasi Email Baru");
  });

  it("renders Reauthentication email with 6-digit {{ .Token }} display block and canonical branding", () => {
    const html = buildDompetkuEmailHtml(reauthenticationTemplate);
    expect(html).toContain("{{ .Token }}");
    expect(html).toContain("Kode Verifikasi");
    expect(html).toContain("letter-spacing: 6px");
    expect(html).toContain(CANONICAL_ORIGIN);
    expect(html).not.toContain("token_hash");
  });

  it("renders User Invitation email with canonical TokenHash link and type=invite", () => {
    const html = buildDompetkuEmailHtml(inviteUserTemplate);
    expect(html).toContain("Terima Undangan & Mulai");
    expect(html).toContain(
      "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/auth/verified"
    );
  });

  it("renders Security Notification with security check CTA to canonical /keamanan", () => {
    const html = buildDompetkuEmailHtml(securityAlertTemplate);
    expect(html).toContain("{{ .Email }}");
    expect(html).toContain("https://www.getdompetku.my.id/keamanan");
  });
});
