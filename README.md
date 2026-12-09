# Sistem Rekapan Pemakaian Kendaraan Operasional (General Affair)

Aplikasi web pengganti Excel `contoh.xlsx`: master data dinamis, pencatatan transaksi, riwayat per driver,
dashboard, export Excel/PDF, hak akses 3 role, dan penghapusan permanen yang terkontrol.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, RLS) · ExcelJS · jsPDF · Recharts · Zod

## 1. Prasyarat
- Node.js 18.17+ (disarankan 20)
- Akun dan project Supabase (gratis cukup)

## 2. Instalasi
```bash
npm install
cp .env.example .env.local     # lalu isi nilainya (langkah 3)
```

## 3. Setup Supabase
1. Buat project baru di https://supabase.com.
2. **Project Settings → API**, salin ke `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` → Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → anon public key
   - `SUPABASE_SERVICE_ROLE_KEY` → service_role key (**rahasia**, hanya server; dipakai untuk membuat akun pengguna)
3. **SQL Editor** → jalankan berurutan, isi file lengkap:
   1. `supabase/migrations/0001_init.sql` — tabel, constraint, trigger, RLS, fungsi hapus massal
   2. `supabase/migrations/0002_reports.sql` — fungsi agregasi dashboard/ringkasan
   (atau dengan Supabase CLI: `supabase db push`)
4. **Authentication → Providers → Email**: aktifkan. Matikan "Allow new users to sign up" (akun dibuat oleh Super Admin).
5. **Buat Super Admin pertama:** Authentication → Users → *Add user* (isi email + sandi, centang auto-confirm). Lalu di SQL Editor:
   ```sql
   update public.profiles
      set role = 'super_admin', can_export = true, can_permanent_delete = true, full_name = 'Nama Anda'
    where id = (select id from auth.users where email = 'email-anda@perusahaan.com');
   ```
   Setelah itu semua akun lain dibuat dari menu **Manajemen Pengguna**.

## 4. Menjalankan
```bash
npm run dev          # http://localhost:3000
npm run typecheck
npm run build && npm start
```
Deploy ke Vercel: isi ketiga environment variable di atas pada pengaturan project.

## 5. Mengisi data awal
Tidak ada data dummy. Urutan pemakaian: **Master Business Unit** (kode, mis. `FBI`, dan nama PT lengkap) →
**Master Driver** → **Rekapan Transaksi → Tambah transaksi**. Data dari Excel lama dimasukkan lewat form
(atau impor SQL sendiri ke `vehicle_transactions`; trigger akan mengisi selisih KM dan snapshot nama).

## 6. Role dan hak akses
| | Super Admin | Admin GA | Viewer |
|---|---|---|---|
| Dashboard, rekapan, riwayat driver | ✔ | ✔ | ✔ |
| Master driver & Business Unit | ✔ | ✔ | – |
| Tambah/ubah transaksi | ✔ | ✔ | – |
| Export Excel/PDF | ✔ | ✔ | bila `can_export` |
| Hapus transaksi / bulk delete / cleanup | ✔ | bila `can_permanent_delete` | – |
| Manajemen pengguna | ✔ | – | – |

Hak akses diterapkan di **tiga lapis**: menu/tombol (frontend), pengecekan di Server Action & route export (server),
dan **RLS** di PostgreSQL (database). Menyembunyikan tombol saja tidak cukup; menembak API langsung tetap ditolak database.

## 7. Aturan bisnis yang ditegakkan di database
- `km_difference` dihitung **trigger** (`KM kembali − KM berangkat`); nilai dari klien diabaikan. Constraint menolak KM kembali < KM berangkat.
- Biaya `NOT NULL DEFAULT 0` dan `CHECK >= 0`; `total_cost` adalah *generated column*.
- Nama driver, nama dan kode Business Unit disalin sebagai **snapshot** saat transaksi dibuat; mengganti nama master tidak mengubah riwayat.
- Driver/Business Unit **nonaktif ditolak** pada transaksi baru; riwayat lama tetap ada.
- FK `ON DELETE RESTRICT`: master yang dipakai transaksi tidak bisa dihapus.
- Hard delete hanya lewat fungsi `bulk_delete_transactions` (atomik, satu transaksi DB, cek izin + RLS). Tidak ada penghapusan otomatis.
- Pembuat/pengubah (`created_by`, `updated_by`) dan timestamp diisi trigger.

## 8. Penyesuaian terhadap `contoh.xlsx`
Hasil pemeriksaan file contoh dan keputusan desainnya:
- **Bensin** berupa teks indikator (`8 bar`) → disimpan `text`, bukan angka.
- **Jam** semula teks `12'00` → disimpan `time`; export Excel menampilkan kembali `12'00`, UI/PDF memakai format 24 jam `HH:mm` (mis. 20:00), tanpa AM/PM.
- Pemesan, jam, bensin, dan KM **boleh kosong** (seperti baris 7 di contoh). Selisih KM kosong bila salah satu KM kosong.
- Kolom **PT** berisi **kode** (`FBI`) → export menampilkan kode; nama lengkap tampil di detail dan tooltip.
- Struktur export Excel: judul `E2:M2`, `GENERAL AFFAIR` `E3:M3`, header 3 baris (baris 6 setinggi 4,5), panel beku di baris 7,
  format tanggal `d-mmm-yy`, format Rupiah akuntansi `Rp`. Grup **ITEM** digabung `N4:R4` (di file asli hanya `N4:Q4`, sehingga LAIN-LAIN tertinggal).
  Total KM dan total biaya memakai rumus `SUM`. Nama sheet mengikuti periode (mis. `JANUARI 2026`).

## 9. Export
`/api/export/excel` dan `/api/export/pdf` memakai **filter aktif** yang sama dengan halaman (periode, driver, PT, pencarian, urutan),
membaca data langsung dari Supabase secara bertahap (1.000 baris/batch, batas 50.000 baris per file).
PDF: A4 landscape, header tabel berulang, nomor halaman, baris tidak terpotong antar halaman, total di akhir.

## 10. Struktur proyek
```
src/app/(app)/…        halaman (dashboard, rekapan, riwayat-driver, master-*, manajemen-*, pengaturan)
src/app/actions/…      Server Actions (validasi Zod + cek izin + akses DB)
src/app/api/export/…   route export Excel & PDF
src/lib/…              supabase client, auth/izin, query & filter, validasi, format, export
src/components/…       komponen UI reusable
supabase/migrations/   SQL migrasi (skema, constraint, trigger, RLS, fungsi)
```

## 11. Catatan keamanan & batasan
- `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server (manajemen akun). Jangan memberi awalan `NEXT_PUBLIC_`.
- Pencarian dibersihkan dari karakter sintaks filter PostgREST sebelum dipakai.
- Cleanup berdasarkan filter tidak memakai kolom pencarian teks (hanya driver, PT, periode) agar jumlah yang ditampilkan sama persis dengan yang dihapus.
- Tidak ada audit log (dihapus agar database tidak membengkak). Jejak ringan tetap ada di kolom `created_by/updated_by` dan timestamp tiap transaksi.
- Bila database sudah dibuat dari versi lama (yang masih punya audit), jalankan `supabase/migrations/0003_drop_audit_logs.sql` sekali.
- Aplikasi ini belum diuji terhadap project Supabase sungguhan di lingkungan pembuatan; lakukan uji alur penuh (login → master → transaksi → export → hapus) di project Supabase Anda sebelum dipakai produksi.
