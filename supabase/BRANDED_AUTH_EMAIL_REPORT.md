# DOMPETKU — BRANDED AUTHENTICATION EMAIL SYSTEM
**Status Implementasi:** Kode & Template Siap (Menunggu Konfigurasi Manual DNS & Supabase oleh Project Owner)

---

## 1. Ringkasan Eksekutif

Sistem email autentikasi bawaan Supabase kini telah digantikan dengan identitas visual resmi **Dompetku**. Seluruh komponen repository telah diimplementasikan secara menyeluruh tanpa mengubah mekanisme autentikasi dan keamanan Supabase yang ada:
- **Design System Email:** Menggunakan palet resmi `#008A78` (Primary Teal), background `#F0F4F5`, container `#FFFFFF` (max-width `560px`), font stack sistem native, serta kompatibel 100% dengan Gmail, Outlook (VML fallback), dan Apple Mail.
- **7 Template Email Berbahasa Indonesia:** Confirm Signup, Reset Password, Magic Link, Change Email, Reauthentication (OTP 6 digit), User Invitation, dan Security Alert.
- **Layar Post-Registration "Cek Email Kamu!":** Dilengkapi tombol pintar *Buka Gmail*, penghitung waktu mundur *Kirim Ulang* (cooldown 60 detik), ganti alamat email, dan penanganan galat transparan.
- **Layar Hasil Verifikasi "Email Berhasil Diverifikasi!":** Rute `/auth/verified` dan callback `/auth/confirm` / `/auth/callback` dengan proteksi *open redirect* dan navigasi mulus ke aplikasi.
- **Panduan Custom SMTP:** Prosedur integrasi Resend, DNS SPF/DKIM/DMARC, serta konfigurasi Supabase Custom SMTP tanpa mengekspos kredensial rahasia.

---

## 2. Status Konfigurasi SMTP & Domain

> [!WARNING]
> **Status SMTP Saat Ini:** *Belum Terhubung ke Domain Produksi*
> Berdasarkan inspeksi DNS publik terhadap domain `getdompetku.my.id` (Nameserver: `sitequ.id`), belum ditemukan catatan TXT (SPF), DKIM, maupun DMARC untuk email. Belum ada kredensial Resend SMTP di lingkungan Supabase.
> **PENTING:** Email saat ini masih menggunakan pengirim default bawaan Supabase hingga pemilik domain menyelesaikan langkah konfigurasi DNS dan Custom SMTP di bawah ini.

| Parameter | Konfigurasi Target | Status Saat Ini | Tindakan Diperlukan |
| :--- | :--- | :--- | :--- |
| **Sender Name** | `Dompetku` | Default Supabase | Masukkan di Supabase SMTP Settings |
| **Sender Email** | `halo@getdompetku.my.id` | Default Supabase | Masukkan di Supabase SMTP Settings (Mengatasi Resend "Don't use no-reply") |
| **Domain** | `getdompetku.my.id` | NS aktif di Sitequ | Tambahkan TXT SPF, DKIM, DMARC |
| **Canonical Link Origin** | `https://www.getdompetku.my.id` | First-party routes | Mengatasi Resend "Ensure link URLs match sending domain" |
| **Email Provider** | Resend via Custom SMTP | Belum dikonfigurasi | Buat Domain & API Key di Resend |
| **Link Tracking** | Disabled | N/A | Nonaktifkan Click/Open Tracking di Resend |

---

## 3. Langkah Manual Project Owner

### A. Konfigurasi DNS di Provider Domain (Sitequ)
Buka panel kontrol DNS domain `getdompetku.my.id` di Sitequ dan tambahkan catatan berikut sesuai panduan Resend:

1. **SPF (Sender Policy Framework):**
   - **Type:** `TXT`
   - **Name / Host:** `@` (atau `getdompetku.my.id`)
   - **Value:** `v=spf1 include:amazonses.com ~all`
2. **DKIM (DomainKeys Identified Mail):**
   - **Type:** `TXT` (atau `CNAME` sesuai petunjuk dashboard Resend)
   - **Name / Host:** `resend._domainkey` (atau sesuai yang digenerate Resend)
   - **Value:** Nilai kunci publik yang diberikan oleh dashboard Resend
3. **DMARC:**
   - **Type:** `TXT`
   - **Name / Host:** `_dmarc` (atau `_dmarc.getdompetku.my.id`)
   - **Value:** `v=DMARC1; p=none; rua=mailto:dmarc-reports@getdompetku.my.id; sp=none; aspf=r;`
4. **MX Record:**
   - Tambahkan MX record sesuai permintaan Resend jika menggunakan subdomain pengirim khusus.

### B. Konfigurasi Resend
1. Buat akun di [Resend](https://resend.com), klik **Add Domain** -> masukkan `getdompetku.my.id`.
2. Klik **Verify Domain** setelah DNS di Sitequ aktif.
3. Di tab **Settings** domain pada Resend, pastikan **Click Tracking** dan **Open Tracking** berstatus **Disabled**.
4. Di menu **API Keys**, buat kunci baru dengan izin *Sending access* dan salin token `re_...`.

### C. Konfigurasi Supabase Custom SMTP
1. Buka [Supabase Dashboard](https://supabase.com/dashboard) -> **Project Settings** -> **Authentication**.
2. Aktifkan **Enable Custom SMTP**:
   - **Sender email:** `halo@getdompetku.my.id`
   - **Sender name:** `Dompetku`
   - **Host:** `smtp.resend.com`
   - **Port:** `465` (SSL) atau `587` (TLS)
   - **User:** `resend`
   - **Password:** `<MASUKKAN_API_KEY_RESEND_KAMU>`
3. Simpan perubahan.

### D. Pemasangan Template Email HTML di Supabase Dashboard
Masuk ke menu **Authentication** -> **Email Templates** di Supabase, lalu salin file template berikut:
- **Confirm signup:** Salin isi file `supabase/email-templates/confirm-signup.html`
- **Reset password:** Salin isi file `supabase/email-templates/reset-password.html`
- **Magic link:** Salin isi file `supabase/email-templates/magic-link.html`
- **Change email address:** Salin isi file `supabase/email-templates/change-email.html`
- **Reauthentication:** Salin isi file `supabase/email-templates/reauthentication.html`
- **Invite user:** Salin isi file `supabase/email-templates/invite-user.html`

---

## 4. Daftar Berkas yang Dimodifikasi & Ditambahkan

```
📁 Dokumen & Panduan:
├── supabase/SMTP_RESEND_SETUP.md          (Panduan detail langkah manual konfigurasi Resend, DNS, dan Supabase)
└── supabase/email-templates/               (7 Template HTML siap pakai untuk dashboard Supabase)
    ├── confirm-signup.html
    ├── reset-password.html
    ├── magic-link.html
    ├── change-email.html
    ├── reauthentication.html
    ├── invite-user.html
    └── security-alert.html

📁 Asset Publik:
└── public/logo.png                         (Logo transparan resmi Dompetku untuk email HTTPS)

📁 Modul Email & Komponen Antarmuka:
├── src/lib/email/templates.ts              (Generator email HTML, tipografi, VML Outlook fallback & metadata)
├── src/lib/email/templates.test.ts         (Unit test kepatuhan warna, mobile responsive, tag Supabase)
├── src/components/auth/check-email-card.tsx (Komponen post-registration screen dengan smart Gmail action & timer)
├── src/components/auth/check-email-card.test.tsx (Unit test layar cek email)
├── src/app/(auth)/login/page.tsx           (Integrasi mode Cek Email, Lupa Kata Sandi, dan redirect aman)
└── src/app/(auth)/login/login.test.tsx     (Unit test alur login, signup, dan reset password)

📁 Rute Callback & Sukses Verifikasi:
├── src/app/auth/confirm/route.ts           (Route handler verifikasi token_hash/PKCE dengan proteksi open redirect)
├── src/app/auth/confirm/route.test.ts      (Unit test route handler callback)
├── src/app/auth/callback/route.ts          (Alias kompatibilitas route callback)
├── src/app/auth/verified/page.tsx          (Layar "Email Berhasil Diverifikasi!" & penanganan error kedaluwarsa)
├── src/app/auth/verified/verified.test.tsx (Unit test layar status verifikasi)
├── src/lib/supabase/middleware.ts          (Pembaruan bypass otorisasi untuk rute /auth/*)
└── src/lib/supabase/middleware.test.ts     (Pengujian regresi middleware Next.js)
```

---

## 5. Ringkasan Pratinjau Template Email

### 1. Confirm Signup (`confirm-signup.html`)
- **Subjek:** `Verifikasi Email Akun Dompetku Kamu`
- **Preheader:** `Satu langkah lagi untuk mulai mengelola keuanganmu bersama Dompetku.`
- **Headline:** `Selamat Datang di Dompetku!`
- **Pesan:** Satu langkah lagi untuk mulai mengelola keuanganmu dengan lebih mudah dan cerdas. Verifikasi alamat email kamu dengan menekan tombol di bawah ini untuk mengaktifkan akun Dompetku.
- **Tombol CTA:** `Verifikasi Email Saya` &rarr; `{{ .ConfirmationURL }}`
- **Catatan Keamanan:** *Jika kamu tidak merasa mendaftar akun Dompetku, abaikan email ini. Jangan bagikan tautan verifikasi kepada siapa pun.*

### 2. Reset Password (`reset-password.html`)
- **Subjek:** `Atur Ulang Kata Sandi Akun Dompetku`
- **Preheader:** `Permintaan pengaturan ulang kata sandi untuk akun Dompetku kamu.`
- **Headline:** `Atur Ulang Kata Sandi`
- **Tombol CTA:** `Atur Ulang Kata Sandi` &rarr; `{{ .ConfirmationURL }}`
- **Catatan Keamanan:** *Jika kamu tidak meminta pengaturan ulang kata sandi, abaikan email ini. Akunmu tetap aman dan kata sandimu saat ini tidak berubah.*

### 3. Magic Link (`magic-link.html`)
- **Subjek:** `Tautan Masuk Instan ke Dompetku`
- **Headline:** `Masuk Cepat ke Dompetku`
- **Tombol CTA:** `Masuk ke Dompetku` &rarr; `{{ .ConfirmationURL }}`

### 4. Reauthentication (`reauthentication.html`)
- **Subjek:** `Kode Verifikasi Keamanan Dompetku`
- **Headline:** `Konfirmasi Keamanan Akun`
- **Token Display:** Blok kode OTP 6 digit `{{ .Token }}` berlatar belakang `#F0F4F5` dengan garis putus-putus aksen `#008A78`.

---

## 6. Hasil Pengujian Otomatis

Seluruh pengujian unit dan kompilasi build produksi berhasil 100%:
1. **TypeScript Type Check (`npx tsc --noEmit`):** 0 error.
2. **Vitest Suite (`npx vitest run`):** 61 test files, 495 tests **PASSED** (100% pass rate).
   - Pengujian email template (`templates.test.ts`): 9 tests pass.
   - Pengujian layar cek email (`check-email-card.test.tsx`): 7 tests pass.
   - Pengujian form login & register (`login.test.tsx`): 3 tests pass.
   - Pengujian confirm callback (`route.test.ts`): 5 tests pass (termasuk proteksi *open redirect*).
   - Pengujian layar status verifikasi (`verified.test.tsx`): 3 tests pass.
   - Pengujian middleware (`middleware.test.ts`): 6 tests pass.
3. **Next.js Production Build (`npm run build`):** Sukses membangun 63 rute statis dan dinamis tanpa peringatan sintaks.

---

## 7. Halangan Tersisa (Blockers)

Hanya terdapat 1 halangan eksternal:
- **Kredensial dan Entri DNS Pengiriman Email:** Memerlukan akses langsung project owner ke akun registrar domain (`sitequ.id`) dan dashboard Supabase untuk menambahkan catatan DNS dan kunci API Resend.
