/**
 * Dompetku Branded Email Templates System
 *
 * Sesuai panduan desain Dompetku:
 * - Background: #F0F4F5
 * - Email container: #FFFFFF (max 560px)
 * - Primary accent: #008A78
 * - Heading: #172B27
 * - Body text: #52625F
 * - Logo HTTPS Canonical: https://www.getdompetku.my.id/logo.png
 * - Link Origin Canonical: https://www.getdompetku.my.id
 * - First-party verification routes: /auth/confirm?token_hash={{ .TokenHash }}&type=...
 * - Kompatibel dengan Gmail, Outlook (VML fallback), Apple Mail
 * - 100% inline CSS & table-based layout tanpa JS / font eksternal
 * - Opsi imageFree: Menghilangkan seluruh elemen <img>/eksternal untuk memaksimalkan deliverability Gmail
 */

export const CANONICAL_ORIGIN = "https://www.getdompetku.my.id";
export const CANONICAL_LOGO_URL = "https://www.getdompetku.my.id/logo.png";

export interface EmailTemplateConfig {
  id: string;
  name: string;
  subject: string;
  preheader: string;
  headline: string;
  bodyParagraphs: string[];
  ctaText?: string;
  ctaUrl?: string; // First-party verification URL with {{ .TokenHash }}
  tokenCode?: string; // e.g. {{ .Token }}
  secondaryUrlNote?: boolean;
  securityNotice: string;
  closing?: string;
  imageFree?: boolean; // When true: eliminates all <img> and uses premium typography wordmark
}

export function buildDompetkuEmailHtml(config: EmailTemplateConfig): string {
  const ctaBlock = config.ctaText && config.ctaUrl ? `
          <!-- CTA Button -->
          <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 28px 0 20px 0;">
            <tr>
              <td align="center" style="border-radius: 12px; background-color: #008A78;">
                <!--[if mso]>
                <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${config.ctaUrl}" style="height:48px;v-text-anchor:middle;width:240px;" arcsize="25%" strokecolor="#008A78" fillcolor="#008A78">
                <w:anchorlock/>
                <center style="color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;">${config.ctaText}</center>
                </v:roundrect>
                <![endif]-->
                <!--[if !mso]><!-->
                <a href="${config.ctaUrl}" target="_blank" style="background-color: #008A78; border: 1px solid #008A78; border-radius: 12px; color: #FFFFFF; display: inline-block; font-size: 14px; font-weight: 700; line-height: 48px; padding: 0 32px; text-align: center; text-decoration: none; -webkit-text-size-adjust: none; box-shadow: 0 4px 12px rgba(0, 138, 120, 0.25);">
                  ${config.ctaText}
                </a>
                <!--<![endif]-->
              </td>
            </tr>
          </table>` : "";

  const tokenBlock = config.tokenCode ? `
          <!-- OTP Code Display -->
          <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 28px 0 24px 0; width: 100%;">
            <tr>
              <td align="center">
                <div style="background-color: #F0F4F5; border: 2px dashed #008A78; border-radius: 14px; padding: 18px 24px; display: inline-block; text-align: center; max-width: 320px; width: 100%;">
                  <span style="display: block; font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: 1px; color: #52625F; margin-bottom: 6px;">Kode Verifikasi Kamu</span>
                  <span style="font-family: 'SF Mono', Consolas, Monaco, monospace; font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #008A78; display: block; line-height: 38px;">${config.tokenCode}</span>
                </div>
              </td>
            </tr>
          </table>` : "";

  const secondaryUrlBlock = (config.secondaryUrlNote && config.ctaUrl) ? `
          <!-- Alternative Link -->
          <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation" style="margin-top: 16px; background-color: #F8FAFA; border: 1px solid #EAEFEF; border-radius: 10px;">
            <tr>
              <td style="padding: 12px 16px; font-size: 11px; color: #52625F; line-height: 17px; word-break: break-all;">
                <span style="font-weight: 600; color: #172B27;">Tautan alternatif:</span><br />
                Jika tombol di atas tidak dapat diklik, salin dan buka tautan berikut di peramban kamu:<br />
                <a href="${config.ctaUrl}" target="_blank" style="color: #008A78; text-decoration: underline; word-break: break-all;">${config.ctaUrl}</a>
              </td>
            </tr>
          </table>` : "";

  const paragraphsHtml = config.bodyParagraphs.map(p => `
              <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 22px; color: #52625F;">
                ${p}
              </p>`).join("");

  const headerHtml = config.imageFree ? `
          <!-- Header Brand (Image-Free Premium Typography Wordmark) -->
          <tr>
            <td align="left" class="header-padding" style="padding: 32px 36px 20px 36px; border-bottom: 1px solid #F0F4F5;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation">
                <tr>
                  <td align="left" valign="middle">
                    <a href="${CANONICAL_ORIGIN}" target="_blank" style="text-decoration: none; display: inline-block;">
                      <span style="font-size: 26px; font-weight: 900; color: #008A78; letter-spacing: -0.6px; display: block; line-height: 30px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">Dompetku.</span>
                      <span style="font-size: 11px; font-weight: 600; color: #52625F; letter-spacing: 0.3px; display: block; line-height: 15px; margin-top: 2px;">Keuangan Pribadi &amp; AI</span>
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>` : `
          <!-- Header Brand -->
          <tr>
            <td align="left" class="header-padding" style="padding: 32px 36px 20px 36px; border-bottom: 1px solid #F0F4F5;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation">
                <tr>
                  <td align="left" valign="middle" style="width: 44px;">
                    <a href="${CANONICAL_ORIGIN}" target="_blank" style="text-decoration: none; display: inline-block;">
                      <img src="${CANONICAL_LOGO_URL}" alt="Dompetku" width="40" height="40" style="display: block; border: 0; outline: none; text-decoration: none; border-radius: 10px; width: 40px; height: 40px;" />
                    </a>
                  </td>
                  <td align="left" valign="middle" style="padding-left: 12px;">
                    <a href="${CANONICAL_ORIGIN}" target="_blank" style="text-decoration: none;">
                      <span style="font-size: 18px; font-weight: 800; color: #172B27; letter-spacing: -0.3px; display: block; line-height: 22px;">Dompetku</span>
                      <span style="font-size: 11px; font-weight: 500; color: #008A78; letter-spacing: 0.2px; display: block; line-height: 14px;">Keuangan Pribadi &amp; AI</span>
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>`;

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="id">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${config.subject}</title>
  <!--[if mso]>
  <style type="text/css">
    body, table, td, p, a, span { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important; }
  </style>
  <![endif]-->
  <style type="text/css">
    @media only screen and (max-width: 600px) {
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
      .content-padding { padding: 28px 20px !important; }
      .header-padding { padding: 24px 20px 16px 20px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; width: 100% !important; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; background-color: #F0F4F5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #52625F;">
  <!-- Invisible Preheader for Inbox Snippet -->
  <div style="display: none; font-size: 1px; color: #F0F4F5; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">
    ${config.preheader}
    &#847; &zwnj; &nbsp; &#8199; &shy; &#847; &zwnj; &nbsp; &#8199; &shy; &#847; &zwnj; &nbsp; &#8199; &shy; &#847; &zwnj; &nbsp; &#8199; &shy;
  </div>

  <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation" style="background-color: #F0F4F5; min-height: 100%; table-layout: fixed;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <!--[if (gte mso 9)|(IE)]>
        <table align="center" border="0" cellspacing="0" cellpadding="0" width="560">
        <tr>
        <td align="center" valign="top" width="560">
        <![endif]-->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" class="email-container" role="presentation" style="max-width: 560px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 16px rgba(23, 43, 39, 0.04);">

          ${headerHtml}

          <!-- Main Content -->
          <tr>
            <td align="left" class="content-padding" style="padding: 32px 36px 36px 36px;">
              <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 800; color: #172B27; letter-spacing: -0.3px; line-height: 28px;">
                ${config.headline}
              </h1>
              ${paragraphsHtml}
              ${ctaBlock}
              ${tokenBlock}
              ${secondaryUrlBlock}

              <!-- Security Notice -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation" style="margin-top: 24px; border-left: 3px solid #008A78; background-color: #F0F4F5; border-radius: 0 8px 8px 0;">
                <tr>
                  <td style="padding: 12px 16px; font-size: 12px; color: #52625F; line-height: 18px;">
                    <strong style="color: #172B27;">Catatan Keamanan:</strong> ${config.securityNotice}
                  </td>
                </tr>
              </table>

              <!-- Closing -->
              <p style="margin: 28px 0 0 0; font-size: 14px; line-height: 22px; color: #52625F;">
                ${config.closing || "Salam hangat,"}<br />
                <strong style="color: #172B27;">Tim Dompetku</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #F8FAFA; padding: 24px 36px; border-top: 1px solid #EAEFEF; text-align: center;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation">
                <tr>
                  <td align="center" style="font-size: 12px; color: #52625F; line-height: 18px; text-align: center;">
                    <span style="font-weight: 600; color: #172B27;">Dompetku</span> &mdash; Keuangan Pribadi &amp; AI
                    <br />
                    <a href="${CANONICAL_ORIGIN}" target="_blank" style="color: #008A78; text-decoration: none; font-weight: 500;">getdompetku.my.id</a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 10px; font-size: 11px; color: #8C9B98; line-height: 16px; text-align: center;">
                    Email ini dikirim secara otomatis untuk keperluan otentikasi akun resmi Dompetku.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
        <!--[if (gte mso 9)|(IE)]>
        </td>
        </tr>
        </table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Signup Confirmation Email
 * Image-free version for maximum Gmail deliverability and elimination of suspicious warning
 * First-party verification URL: https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/auth/verified
 */
export const signupConfirmationTemplate: EmailTemplateConfig = {
  id: "confirm-signup",
  name: "Konfirmasi Pendaftaran Akun",
  subject: "Verifikasi Email Akun Dompetku Kamu",
  preheader: "Satu langkah lagi untuk mulai mengelola keuanganmu bersama Dompetku.",
  headline: "Selamat Datang di Dompetku!",
  bodyParagraphs: [
    "Satu langkah lagi untuk mulai mengelola keuanganmu dengan lebih mudah dan cerdas.",
    "Verifikasi alamat email kamu dengan menekan tombol di bawah ini untuk mengaktifkan akun Dompetku.",
  ],
  ctaText: "Verifikasi Email Saya",
  ctaUrl: "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/auth/verified",
  secondaryUrlNote: true,
  securityNotice:
    "Jika kamu tidak merasa mendaftar akun Dompetku, abaikan email ini. Jangan bagikan tautan verifikasi kepada siapa pun.",
  closing: "Salam hangat,",
  imageFree: true,
};

/**
 * 2. Reset Password Email
 * First-party verification URL: https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/keamanan?notice=reset_password
 */
export const resetPasswordTemplate: EmailTemplateConfig = {
  id: "reset-password",
  name: "Atur Ulang Kata Sandi",
  subject: "Atur Ulang Kata Sandi Akun Dompetku",
  preheader: "Permintaan pengaturan ulang kata sandi untuk akun Dompetku kamu.",
  headline: "Atur Ulang Kata Sandi",
  bodyParagraphs: [
    "Kami menerima permintaan untuk mengatur ulang kata sandi akun Dompetku milikmu.",
    "Tekan tombol di bawah ini untuk membuat kata sandi baru yang aman bagi akunmu.",
  ],
  ctaText: "Atur Ulang Kata Sandi",
  ctaUrl: "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/keamanan?notice=reset_password",
  secondaryUrlNote: true,
  securityNotice:
    "Jika kamu tidak meminta pengaturan ulang kata sandi, abaikan email ini. Akunmu tetap aman dan kata sandimu saat ini tidak berubah.",
  closing: "Salam hangat,",
};

/**
 * 3. Magic Link Email
 * First-party verification URL: https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink&next=/dompet
 */
export const magicLinkTemplate: EmailTemplateConfig = {
  id: "magic-link",
  name: "Tautan Masuk Instan (Magic Link)",
  subject: "Tautan Masuk Instan ke Dompetku",
  preheader: "Masuk ke akun Dompetku kamu tanpa kata sandi.",
  headline: "Masuk Cepat ke Dompetku",
  bodyParagraphs: [
    "Gunakan tombol di bawah ini untuk langsung masuk ke akun Dompetku kamu secara aman tanpa perlu memasukkan kata sandi.",
    "Tautan ini hanya berlaku untuk satu kali pemakaian dan memiliki batas waktu.",
  ],
  ctaText: "Masuk ke Dompetku",
  ctaUrl: "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink&next=/dompet",
  secondaryUrlNote: true,
  securityNotice:
    "Tautan ini bersifat rahasia dan memberikan akses langsung ke akunmu. Jika kamu tidak meminta tautan masuk ini, abaikan email ini.",
  closing: "Salam hangat,",
};

/**
 * 4. Email Address Change
 * First-party verification URL: https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/keamanan?notice=email_changed
 */
export const changeEmailTemplate: EmailTemplateConfig = {
  id: "change-email",
  name: "Konfirmasi Perubahan Email",
  subject: "Konfirmasi Perubahan Alamat Email Dompetku",
  preheader: "Konfirmasi pemindahan alamat email untuk akun Dompetku kamu.",
  headline: "Konfirmasi Email Baru",
  bodyParagraphs: [
    "Kami menerima permintaan untuk mengubah alamat email akun Dompetku kamu menjadi {{ .NewEmail }}.",
    "Tekan tombol di bawah ini untuk mengonfirmasi bahwa alamat email baru ini aktif dan milik kamu.",
  ],
  ctaText: "Konfirmasi Email Baru",
  ctaUrl: "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/keamanan?notice=email_changed",
  secondaryUrlNote: true,
  securityNotice:
    "Jika kamu tidak meminta perubahan alamat email ini, segera masuk ke akunmu untuk mengamankan kredensial atau hubungi tim bantuan Dompetku.",
  closing: "Salam hangat,",
};

/**
 * 5. Reauthentication
 * Uses 6-digit {{ .Token }} without ConfirmationURL link
 */
export const reauthenticationTemplate: EmailTemplateConfig = {
  id: "reauthentication",
  name: "Kode Verifikasi Keamanan (Reauthentication)",
  subject: "Kode Verifikasi Keamanan Dompetku",
  preheader: "Kode verifikasi sekali pakai untuk konfirmasi tindakan sensitif akunmu.",
  headline: "Konfirmasi Keamanan Akun",
  bodyParagraphs: [
    "Kami mendeteksi permintaan tindakan sensitif pada akun Dompetku kamu.",
    "Masukkan kode verifikasi 6 digit berikut pada aplikasi untuk melanjutkan:",
  ],
  tokenCode: "{{ .Token }}",
  securityNotice:
    "Kode ini bersifat rahasia dan hanya berlaku untuk waktu singkat. Jangan pernah membagikan kode ini kepada siapa pun, termasuk pihak yang mengatasnamakan Dompetku.",
  closing: "Salam hangat,",
};

/**
 * 6. User Invitation
 * First-party verification URL: https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/auth/verified
 */
export const inviteUserTemplate: EmailTemplateConfig = {
  id: "invite-user",
  name: "Undangan Pengguna Baru",
  subject: "Undangan Bergabung ke Dompetku",
  preheader: "Kamu diundang untuk mulai mengelola keuangan bersama Dompetku.",
  headline: "Selamat Datang di Dompetku!",
  bodyParagraphs: [
    "Kamu telah diundang untuk bergabung dan mengelola keuangan dengan lebih mudah, cerdas, dan tenang bersama Dompetku.",
    "Tekan tombol di bawah ini untuk menerima undangan dan mengatur akunmu.",
  ],
  ctaText: "Terima Undangan & Mulai",
  ctaUrl: "https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/auth/verified",
  secondaryUrlNote: true,
  securityNotice:
    "Jika kamu merasa tidak seharusnya menerima undangan ini, kamu dapat mengabaikan email ini.",
  closing: "Salam hangat,",
};

/**
 * 7. Security Alert Notification
 * Custom notification, link to /keamanan
 */
export const securityAlertTemplate: EmailTemplateConfig = {
  id: "security-alert",
  name: "Pemberitahuan Keamanan Akun",
  subject: "Pemberitahuan Keamanan Akun Dompetku",
  preheader: "Informasi keamanan akun Dompetku kamu baru saja diperbarui.",
  headline: "Aktivitas Keamanan Akun",
  bodyParagraphs: [
    "Kami memberitahukan bahwa informasi keamanan pada akun Dompetku kamu ({{ .Email }}) baru saja berhasil diperbarui.",
    "Jika tindakan ini memang dilakukan olehmu, kamu tidak perlu mengambil langkah lanjutan apa pun.",
  ],
  ctaText: "Periksa Akun Saya",
  ctaUrl: "https://www.getdompetku.my.id/keamanan",
  secondaryUrlNote: false,
  securityNotice:
    "PENTING: Jika kamu TIDAK merasa melakukan perubahan ini, segera amankan akun kamu dengan mengatur ulang kata sandi atau menghubungi bantuan Dompetku.",
  closing: "Salam hangat,",
};

export const ALL_EMAIL_TEMPLATES: EmailTemplateConfig[] = [
  signupConfirmationTemplate,
  resetPasswordTemplate,
  magicLinkTemplate,
  changeEmailTemplate,
  reauthenticationTemplate,
  inviteUserTemplate,
  securityAlertTemplate,
];
