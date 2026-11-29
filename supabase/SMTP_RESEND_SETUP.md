# Panduan Konfigurasi Custom SMTP Resend & Template Email Dompetku

Dokumen ini memuat langkah manual terverifikasi untuk pemilik proyek (*Project Owner*) dalam mengonfigurasi pengiriman email autentikasi bermerek resmi **Dompetku** menggunakan **Resend** dan **Supabase Custom SMTP**, serta menyelesaikan peringatan *Resend Deliverability Insights*:
1. **Ensure link URLs match sending domain** (Penyelarasan domain tautan dengan domain pengirim).
2. **Don't use "no-reply"** (Penggunaan alamat pengirim ramah reputasi).

---

## 1. Identitas Pengirim & Domain Canonical

- **Nama Pengirim:** `Dompetku`
- **Email Pengirim Resmi (Anti-Spam & Deliverability Best Practice):** `halo@getdompetku.my.id`
  *(Alternatif: `bantuan@getdompetku.my.id` atau `auth@getdompetku.my.id`. Jangan gunakan `noreply@` atau `no-reply@` karena penyedia email seperti Gmail dan Outlook menurunkan skor reputasi pengirim yang tidak mengizinkan balasan).*
- **Domain Canonical Aplikasi:** `https://www.getdompetku.my.id` *(Origin terverifikasi produksi Vercel; apex `https://getdompetku.my.id` diteruskan otomatis via 308 redirect)*.
- **Penyedia SMTP:** Resend (`smtp.resend.com`)
- **Penyedia DNS Domain:** Sitequ (`ns1.sitequ.id`, `ns2.sitequ.id`, `ns3.sitequ.id`, `ns4.sitequ.id`)

---

## 2. Resolusi Deliverability Insights Resend

### Peringatan 1: "Ensure link URLs match sending domain"
- **Penyebab:** Sebelumnya tautan verifikasi menggunakan variabel bawaan Supabase `{{ .ConfirmationURL }}`, yang mengarahkan pengguna ke domain Supabase (`https://<project-ref>.supabase.co/auth/v1/verify?...`). Ketika email dikirim dari domain `getdompetku.my.id`, ketidakcocokan domain ini memicu peringatan phishing dan filter spam pada Resend dan penyedia inbox (Gmail/Outlook).
- **Solusi yang Diterapkan:** Tautan verifikasi diganti dengan tautan *first-party* canonical yang mengarah langsung ke domain aplikasi menggunakan Supabase `{{ .TokenHash }}`:
  `https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=<FLOW_TYPE>&next=<SAFE_NEXT>`
- **Perlindungan Scanner Tautan:** Tautan dilengkapi proteksi *interstitial confirmation* pada `GET /auth/confirm` untuk mencegah bot *anti-spam scanner* (seperti Microsoft Defender / Outlook Safe Links) mengonsumsi *single-use token* secara prematur sebelum pengguna manusia mengekliknya. Eksekusi `verifyOtp` dijalankan dengan aman via aksi konfirmasi `POST` di server.

### Peringatan 2: "Don't use 'no-reply'"
- **Penyebab:** Alamat `no-reply@` atau `noreply@` diidentifikasi oleh algoritma pemeringkat email sebagai sinyal ledakan sepihak (*one-way blast*) dan kurang dipercaya.
- **Solusi yang Diterapkan:** Standar alamat pengirim dialihkan ke `halo@getdompetku.my.id`. Di sisi aplikasi, pencarian bantuan Gmail disesuaikan ke `from:getdompetku.my.id OR Dompetku`.

---

## 3. Langkah 1: Pendaftaran & Verifikasi Domain di Resend

1. Masuk ke dashboard [Resend](https://resend.com).
2. Buka menu **Domains** -> klik **Add Domain**.
3. Masukkan nama domain: `getdompetku.my.id`.
4. Pilih region terdekat: `ap-southeast-1` (Singapore).
5. Resend akan memberikan 3 set catatan DNS:
   - **DKIM (DomainKeys Identified Mail):** Type `TXT` (atau `CNAME`), misal `resend._domainkey.getdompetku.my.id`
   - **SPF (Sender Policy Framework):** Type `TXT` pada host `@` / `getdompetku.my.id` dengan nilai `v=spf1 include:amazonses.com ~all`
   - **MX Record (Feedback/Bounce):** Type `MX` dengan priority `10` ke endpoint bounce Resend
6. Buka panel kontrol DNS domain di registrar/hosting (Sitequ):
   - Masukkan catatan **DKIM**, **SPF**, dan **MX** persis sesuai yang ditampilkan di Resend.
   - Tambahkan catatan **DMARC** untuk proteksi reputasi:
     - **Type:** `TXT`
     - **Host / Name:** `_dmarc` (atau `_dmarc.getdompetku.my.id`)
     - **Value:** `v=DMARC1; p=none; rua=mailto:dmarc-reports@getdompetku.my.id; sp=none; aspf=r;`
7. Kembali ke Resend dan klik **Verify Domain**. Tunggu hingga semua status DNS bertanda centang hijau (**Verified**).

> [!IMPORTANT]
> **Matikan Link Tracking di Resend:**
> Pada pengaturan domain di Resend (**Domain Settings** -> **Tracking**), pastikan **Open Tracking** dan **Click Tracking** berstatus **Disabled**.
> *Alasan:* Click tracking akan membungkus link dengan domain redirect tracking Resend pihak ketiga, merusak hash OTP verifikasi, serta memicu peringatan domain mismatch.

---

## 4. Langkah 2: Buat Kunci API SMTP Resend

1. Di dashboard Resend, buka menu **API Keys**.
2. Klik **Create API Key**.
3. Beri nama: `dompetku-supabase-auth`.
4. Permissions: **Sending access** (Domain: `getdompetku.my.id`).
5. Salin token API yang diawali dengan `re_...` (simpan di password manager pribadi; **JANGAN di-commit ke Git atau dibagikan**).

---

## 5. Langkah 3: Konfigurasi Custom SMTP di Supabase Dashboard

1. Buka dashboard proyek [Supabase](https://supabase.com/dashboard).
2. Navigasi ke **Project Settings** -> **Authentication**.
3. Gulir ke bagian **SMTP Settings**, aktifkan tombol toggle **Enable Custom SMTP**:
   - **Sender email:** `halo@getdompetku.my.id`
   - **Sender name:** `Dompetku`
   - **Host:** `smtp.resend.com`
   - **Port:** `465` (atau `587`)
   - **Encryption:** `SSL` (jika port 465) atau `TLS` (jika port 587)
   - **Username:** `resend`
   - **Password:** `<MASUKKAN_RESEND_API_KEY_KAMU>` (format `re_...`)
4. Klik **Save changes**.

---

## 6. Langkah 4: Konfigurasi URL Configuration & Redirect URLs Eksak di Supabase

Untuk keamanan maksimal dan mencegah *open redirect* tanpa menggunakan wildcard (`**`) yang berlebihan, daftarkan rute redirect produksi eksak berikut:
1. Di Supabase -> **Authentication** -> **URL Configuration**:
   - **Site URL:** `https://www.getdompetku.my.id`
   - **Redirect URLs (Rute Produksi & Pengujian Eksak):**
     - `https://www.getdompetku.my.id/auth/confirm`
     - `https://www.getdompetku.my.id/auth/callback`
     - `https://www.getdompetku.my.id/auth/verified`
     - `https://www.getdompetku.my.id/keamanan`
     - `https://www.getdompetku.my.id/dompet`
     - `https://www.getdompetku.my.id/`
     - `https://getdompetku.my.id/auth/confirm`
     - `https://getdompetku.my.id/auth/callback`
     - `https://getdompetku.my.id/auth/verified`
     - `https://getdompetku.my.id/keamanan`
     - `https://getdompetku.my.id/dompet`
     - `https://getdompetku.my.id/`
     - `http://localhost:3000/auth/confirm`
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/auth/verified`
     - `http://localhost:3000/keamanan`
     - `http://localhost:3000/dompet`
     - `http://localhost:3000/`
2. Klik **Save**.

---

## 7. Langkah 5: Pemasangan Template Email HTML di Supabase Dashboard

> [!CAUTION]
> **ATURAN KESELAMATAN DEPLOYMENT:**
> **JANGAN** mengubah template di Supabase Dashboard sebelum rute aplikasi baru (`/auth/confirm` yang mendukung `token_hash` dan `POST`) ter-deploy dan aktif di production (Vercel). Jika template diubah lebih dulu, link email yang masuk ke user akan gagal sebelum rute baru aktif!

Daftar template yang **MEMERLUKAN PENGGANTIAN MANUAL** di Supabase Dashboard (**Authentication** -> **Email Templates**):

| # | Nama Template di Supabase | File Sumber Kode | OTP Type | Target Link di Template |
| :- | :------------------------ | :--------------- | :------- | :---------------------- |
| 1 | **Confirm signup** | `supabase/email-templates/confirm-signup.html` | `signup` | `https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/auth/verified` |
| 2 | **Reset password** | `supabase/email-templates/reset-password.html` | `recovery` | `https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/keamanan?notice=reset_password` |
| 3 | **Magic link** | `supabase/email-templates/magic-link.html` | `magiclink` | `https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink&next=/dompet` |
| 4 | **Change email address** | `supabase/email-templates/change-email.html` | `email_change` | `https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/keamanan?notice=email_changed` |
| 5 | **Invite user** | `supabase/email-templates/invite-user.html` | `invite` | `https://www.getdompetku.my.id/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/auth/verified` |
| 6 | **Reauthentication** | `supabase/email-templates/reauthentication.html` | *N/A (Kode OTP)* | Menggunakan kode 6 digit `{{ .Token }}`. Tidak memiliki tautan verifikasi. |

*Catatan: Template ke-7 (`security-alert.html`) adalah template notifikasi internal aplikasi/transaksional yang tidak ada di menu Email Templates Supabase Dashboard.*

---

## 8. Ringkasan Status & Matriks Verifikasi

| Komponen | Status | Hasil Uji |
| :--- | :--- | :--- |
| **Email HTML Templates (7)** | **Telah Diselaraskan** | 100% bebas dari `{{ .ConfirmationURL }}`, menggunakan `{{ .TokenHash }}`, Outlook VML teruji |
| **Proteksi Scanner Tautan** | **Aktif** | GET menyajikan interstitial HTML (token utuh), POST memverifikasi OTP |
| **Verifikasi Token Valid** | **Teruji** | Berhasil `verifyOtp` dan redirect aman ke tujuan yang ditentukan |
| **Penanganan Token Kedaluwarsa/Reused** | **Teruji** | Menampilkan layar galat ramah di `/auth/verified` dengan formulir kirim ulang |
| **Pencegahan Open Redirect** | **Teruji** | Memblokir `//`, `/\`, `/\\`, `https://`, `javascript:`, karakter kontrol |
| **Pencegahan Kebocoran Token** | **Teruji** | `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, token tidak dibocorkan di URL galat |
| **Sender Email Deliverability** | **Selesai** | Rekomendasi `halo@getdompetku.my.id` menyelesaikan peringatan Resend |
