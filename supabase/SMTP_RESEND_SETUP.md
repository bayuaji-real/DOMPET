# Panduan Konfigurasi Custom SMTP Resend & Template Email Dompetku

Dokumen ini memuat langkah manual terverifikasi untuk pemilik proyek (*Project Owner*) dalam mengonfigurasi pengiriman email autentikasi bermerek resmi **Dompetku** menggunakan **Resend** dan **Supabase Custom SMTP**.

---

## 1. Identitas Pengirim Resmi

- **Nama Pengirim:** `Dompetku`
- **Email Pengirim:** `noreply@getdompetku.my.id`
- **Domain Website:** `https://getdompetku.my.id`
- **Penyedia SMTP:** Resend (`smtp.resend.com`)
- **Penyedia DNS Domain:** Sitequ (`ns1.sitequ.id`, `ns2.sitequ.id`, `ns3.sitequ.id`, `ns4.sitequ.id`)

---

## 2. Langkah 1: Pendaftaran & Verifikasi Domain di Resend

1. Masuk ke dashboard [Resend](https://resend.com).
2. Buka menu **Domains** -> klik **Add Domain**.
3. Masukkan nama domain: `getdompetku.my.id` (atau subdomain pengirim seperti `mail.getdompetku.my.id` jika diinginkan).
4. Pilih region terdekat (misal: `ap-southeast-1` Singapore atau default `us-east-1`).
5. Resend akan memberikan 3 set catatan DNS:
   - **DKIM (DomainKeys Identified Mail):** Type `TXT` (atau `CNAME`), misal `resend._domainkey.getdompetku.my.id`
   - **SPF (Sender Policy Framework):** Type `TXT` pada host `@` / `getdompetku.my.id` dengan nilai `v=spf1 include:amazonses.com ~all`
   - **MX Record (Feedback/Bounce):** Type `MX` dengan priority `10` ke endpoint bounce Resend
6. Buka panel kontrol DNS domain di registrar/hosting (Sitequ):
   - Masukkan catatan **DKIM**, **SPF**, dan **MX** persis sesuai yang ditampilkan di Resend.
   - Tambahkan catatan **DMARC** (jika belum ada) untuk mencegah pemalsuan email:
     - **Type:** `TXT`
     - **Host / Name:** `_dmarc` (atau `_dmarc.getdompetku.my.id`)
     - **Value:** `v=DMARC1; p=none; rua=mailto:dmarc-reports@getdompetku.my.id; sp=none; aspf=r;`
7. Kembali ke Resend dan klik **Verify Domain**. Tunggu hingga semua status DNS bertanda centang hijau (**Verified**).

> [!IMPORTANT]
> **Matikan Link Tracking di Resend:**
> Pada pengaturan domain di Resend (**Domain Settings** -> **Tracking**), nonaktifkan **Open Tracking** dan **Click Tracking**.
> *Alasan:* Pelacakan tautan akan membungkus tautan konfirmasi Supabase dengan URL pelacak, yang dapat merusak token verifikasi, verifikasi hash OTP, atau memicu peringatan phishing di email client.

---

## 3. Langkah 2: Buat Kunci API SMTP Resend

1. Di dashboard Resend, buka menu **API Keys**.
2. Klik **Create API Key**.
3. Beri nama: `dompetku-supabase-auth`.
4. Permissions: **Sending access** (Domain: `getdompetku.my.id`).
5. Salin token API yang diawali dengan `re_...` (simpan di password manager pribadi; **JANGAN di-commit ke Git atau dibagikan**).

---

## 4. Langkah 3: Konfigurasi Custom SMTP di Supabase Dashboard

1. Buka dashboard proyek [Supabase](https://supabase.com/dashboard).
2. Navigasi ke **Project Settings** -> **Authentication**.
3. Gulir ke bagian **SMTP Settings**, aktifkan tombol toggle **Enable Custom SMTP**:
   - **Sender email:** `noreply@getdompetku.my.id`
   - **Sender name:** `Dompetku`
   - **Host:** `smtp.resend.com`
   - **Port:** `465` (atau `587`)
   - **Encryption:** `SSL` (jika port 465) atau `TLS` (jika port 587)
   - **Username:** `resend`
   - **Password:** `<MASUKKAN_RESEND_API_KEY_KAMU>` (format `re_...`)
4. Klik **Save changes**.

---

## 5. Langkah 4: Pasang Template Email HTML Dompetku

Template HTML email resmi telah dibuat dengan standar desain Dompetku (`#008A78`, background `#F0F4F5`, container 560px, logo resmi HTTPS, kompatibel dengan Gmail, Apple Mail, dan Outlook).

Buka dashboard Supabase -> **Authentication** -> **Email Templates**, lalu perbarui masing-masing jenis email:

### 1. Confirm signup (Konfirmasi Pendaftaran)
- **Subject:** `Verifikasi Email Akun Dompetku Kamu`
- **Body HTML:** Salin isi file [`supabase/email-templates/confirm-signup.html`](file:///Users/Pribadi/WEBSITE/DOMPET/supabase/email-templates/confirm-signup.html)

### 2. Reset password (Atur Ulang Kata Sandi)
- **Subject:** `Atur Ulang Kata Sandi Akun Dompetku`
- **Body HTML:** Salin isi file [`supabase/email-templates/reset-password.html`](file:///Users/Pribadi/WEBSITE/DOMPET/supabase/email-templates/reset-password.html)

### 3. Magic link (Tautan Masuk Instan)
- **Subject:** `Tautan Masuk Instan ke Dompetku`
- **Body HTML:** Salin isi file [`supabase/email-templates/magic-link.html`](file:///Users/Pribadi/WEBSITE/DOMPET/supabase/email-templates/magic-link.html)

### 4. Change email address (Ubah Alamat Email)
- **Subject:** `Konfirmasi Perubahan Alamat Email Dompetku`
- **Body HTML:** Salin isi file [`supabase/email-templates/change-email.html`](file:///Users/Pribadi/WEBSITE/DOMPET/supabase/email-templates/change-email.html)

### 5. Reauthentication (Kode Keamanan Sekali Pakai)
- **Subject:** `Kode Verifikasi Keamanan Dompetku`
- **Body HTML:** Salin isi file [`supabase/email-templates/reauthentication.html`](file:///Users/Pribadi/WEBSITE/DOMPET/supabase/email-templates/reauthentication.html)

### 6. Invite user (Undangan Pengguna)
- **Subject:** `Undangan Bergabung ke Dompetku`
- **Body HTML:** Salin isi file [`supabase/email-templates/invite-user.html`](file:///Users/Pribadi/WEBSITE/DOMPET/supabase/email-templates/invite-user.html)

---

## 6. Langkah 5: Konfigurasi Redirect URLs di Supabase

Untuk memastikan keamanan autentikasi dan mencegah *open redirect*:
1. Di Supabase -> **Authentication** -> **URL Configuration**:
   - **Site URL:** `https://getdompetku.my.id`
   - **Redirect URLs:** Tambahkan daftar berikut:
     - `https://getdompetku.my.id/**`
     - `https://getdompetku.my.id/auth/confirm`
     - `https://getdompetku.my.id/auth/callback`
     - `https://getdompetku.my.id/auth/verified`
     - `http://localhost:3000/**` *(hanya untuk pengujian lokal)*

---

## 7. Status & Pengujian Verifikasi

| Komponen | Status Saat Ini | Tindakan Lanjutan |
| :--- | :--- | :--- |
| **Email HTML Templates** | **Selesai** (7 template di `supabase/email-templates/`) | Salin ke Dashboard Supabase |
| **Layar Cek Email** | **Selesai** (`CheckEmailCard` & `login/page.tsx`) | Teruji pada unit test & build |
| **Layar Berhasil Verifikasi** | **Selesai** (`/auth/verified` & `/auth/confirm`) | Teruji pada unit test & build |
| **Domain DNS (SPF/DKIM/DMARC)** | Belum dikonfigurasi di Sitequ DNS | Perlu entri manual DNS oleh pemilik domain |
| **Kredensial Resend SMTP** | Belum ada di Supabase | Perlu input API Key di dashboard Supabase |
