import { describe, it, expect } from "vitest";
import {
  ALL_EMAIL_TEMPLATES,
  buildDompetkuEmailHtml,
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

  it("applies the brand color scheme and design tokens to all templates", () => {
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
      // Public HTTPS logo asset and alt
      expect(html).toContain('src="https://getdompetku.my.id/logo.png"');
      expect(html).toContain('alt="Dompetku"');
      // Footer info
      expect(html).toContain("getdompetku.my.id");
      expect(html).toContain("Dompetku");
      // Outlook compatibility tags
      expect(html).toContain("<!--[if mso]>");
      // No scripts or external fonts
      expect(html).not.toContain("<script");
      expect(html).not.toContain("fonts.googleapis.com");
    }
  });

  it("renders Signup Confirmation email with exact required copy and Supabase tags", () => {
    const html = buildDompetkuEmailHtml(signupConfirmationTemplate);
    expect(signupConfirmationTemplate.subject).toBe("Verifikasi Email Akun Dompetku Kamu");
    expect(signupConfirmationTemplate.preheader).toBe(
      "Satu langkah lagi untuk mulai mengelola keuanganmu bersama Dompetku."
    );
    expect(html).toContain("Selamat Datang di Dompetku!");
    expect(html).toContain("Satu langkah lagi untuk mulai mengelola keuanganmu");
    expect(html).toContain("Verifikasi Email Saya");
    expect(html).toContain("{{ .ConfirmationURL }}");
    expect(html).toContain("Jika kamu tidak merasa mendaftar akun Dompetku");
    expect(html).toContain("Tim Dompetku");
  });

  it("renders Reset Password email with required copy and tags", () => {
    const html = buildDompetkuEmailHtml(resetPasswordTemplate);
    expect(resetPasswordTemplate.subject).toBe("Atur Ulang Kata Sandi Akun Dompetku");
    expect(html).toContain("Atur Ulang Kata Sandi");
    expect(html).toContain("{{ .ConfirmationURL }}");
    expect(html).toContain("Jika kamu tidak meminta pengaturan ulang kata sandi");
  });

  it("renders Magic Link email with required copy and tags", () => {
    const html = buildDompetkuEmailHtml(magicLinkTemplate);
    expect(html).toContain("Masuk Cepat ke Dompetku");
    expect(html).toContain("{{ .ConfirmationURL }}");
    expect(html).toContain("Tautan Masuk Instan");
  });

  it("renders Change Email template with {{ .NewEmail }} and {{ .ConfirmationURL }}", () => {
    const html = buildDompetkuEmailHtml(changeEmailTemplate);
    expect(html).toContain("{{ .NewEmail }}");
    expect(html).toContain("{{ .ConfirmationURL }}");
    expect(html).toContain("Konfirmasi Email Baru");
  });

  it("renders Reauthentication email with 6-digit {{ .Token }} display block", () => {
    const html = buildDompetkuEmailHtml(reauthenticationTemplate);
    expect(html).toContain("{{ .Token }}");
    expect(html).toContain("Kode Verifikasi");
    expect(html).toContain("letter-spacing: 6px");
  });

  it("renders User Invitation email with valid invitation CTA", () => {
    const html = buildDompetkuEmailHtml(inviteUserTemplate);
    expect(html).toContain("Terima Undangan & Mulai");
    expect(html).toContain("{{ .ConfirmationURL }}");
  });

  it("renders Security Notification with security check CTA", () => {
    const html = buildDompetkuEmailHtml(securityAlertTemplate);
    expect(html).toContain("{{ .Email }}");
    expect(html).toContain("https://getdompetku.my.id/keamanan");
  });
});
