# Ulasan pengalaman layanan Cermatify

MVP lokal, 4 Desember 2026. Pemilik menyetujui ulasan Cermatify dengan izin pengguna dan moderasi admin. Pengujian tidak menulis data produksi, menerbitkan Hosting, mengubah proses Play Store atau membuat AAB.

## Cara memakai

1. Mahasiswa membuka **Riwayat order → Selesai → Ulasan Cermatify**. Backend memeriksa pemilik order dan status `completed`. Jika admin baru menandai selesai, muat ulang riwayat.
2. Pilih nilai 1–5 dan tulis masukan (maksimal 600 karakter). Tanpa izin publikasi, masukan hanya dapat dibaca penulis dan admin aktif.
3. Jika ingin tampil di landing, centang izin, isi nama publik/alias (2–60 karakter) dan komentar minimal 20 karakter. Jangan menulis kontak pribadi atau isi proposal. Status menjadi **Menunggu tinjauan admin**; ini belum publikasi.
4. Admin membuka **Order → Ulasan Cermatify**, meninjau filter Menunggu dan memilih **Tinjau untuk publikasi → Tampilkan** atau tidak menampilkan dengan catatan. Admin tidak dapat mengganti kutipan, nilai atau nama pengguna. Nilai rendah tetap dapat disetujui.
5. Landing membaca maksimal 12 ulasan publik terbaru, memakai desain kartu/baris yang sudah ada. Catatan privat, UID, identitas order, email, telepon dan catatan admin tidak masuk salinan publik. Jika belum ada yang disetujui, bagian ulasan asli disembunyikan; tidak diisi data fiktif.
6. Pengguna dapat membuka formulir lagi, memperbarui ulasan, atau **Tarik izin publikasi**. Edit menarik versi publik lama, menambah revisi dan memerlukan moderasi ulang. Penarikan izin menghapus salinan publik dalam transaksi yang sama. Admin juga dapat menarik publikasi tanpa menghapus masukan asli.

Satu order mempunyai satu ulasan yang dapat diperbarui. Rating ini menilai pengalaman layanan Cermatify; tidak mengubah rating mentor, feedback privat pilot mentoring, atau rating Google Play. Penarikan izin publikasi berbeda dari permintaan penghapusan seluruh akun/data yang sudah mempunyai jalur bantuan tersendiri.

## Menjalankan lokal

Gunakan Auth 9099 dan Firestore 8080 proyek **demo-cermatify-pilot**. Entry normal `lib/main.dart` masih memakai Firebase produksi; alamat localhost saja tidak mengalihkan backend ke emulator.

```powershell
node pilot/prepare.cjs
# Terminal 1, hanya jika emulator belum aktif:
firebase.cmd emulators:start --only auth,firestore --project demo-cermatify-pilot --config firebase.pilot.json
```

Jika emulator sudah berjalan, gunakan proses tersebut. Pastikan rules hasil `prepare` termuat sebelum mencoba; jangan menjalankan instance kedua pada port yang sama. Kemudian pada terminal lain:

```powershell
$env:GCLOUD_PROJECT='demo-cermatify-pilot'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
node scripts/service-reviews/seed.mjs
```

Profil F5 **Cermatify — Lampiran Drive lokal (50 MB, 48 jam)** sekarang juga menyertakan flag `CERMATIFY_SERVICE_REVIEWS=true` dan tetap memakai localhost:51835. Mulai ulang debug setelah profil berubah. Konfigurasi Cloudinary/entry produksi tetap tersedia.

Pratinjau statis di localhost:51834:

```powershell
flutter build web --debug --target lib/main_attachments.dart --dart-define=CERMATIFY_TEMPORARY_ATTACHMENTS=true --dart-define=CERMATIFY_SERVICE_REVIEWS=true --output build/drive-attachments/web
node scripts/drive-attachments/serve.cjs
```

Akun fixture: **reviewstudent@pilot.test**, **reviewadmin@pilot.test**, **reviewmentor@pilot.test**, **reviewother@pilot.test**. Sandi semuanya **PilotLocal123!**. Mahasiswa mempunyai satu order selesai dan satu order masih diproses. Buka `/#/order-history`; admin memakai `/#/admin/orders`. Ini akun dan order sintetis, bukan akun pelanggan atau data capaian usaha. Seed tidak menghapus database atau ulasan lama. Pengujian browser membuat order/ulasan sintetis tersendiri dan membersihkan hanya record miliknya.

## Data dan keamanan

| Koleksi | Tujuan / akses |
| --- | --- |
| `serviceReviews/{reviewId}` | Masukan asli, rating, alias/consent/timestamp, revisi dan moderasi; penulis customer aktif dan admin aktif |
| `orderReviewLocks/{orderId}` | Pemetaan immutable order ke satu reviewId; akses pemilik/admin, bukan publik |
| `publicTestimonials/{reviewId}` | Salinan publik dengan hanya `rating`, `quote`, `displayName`, `revision`, `publishedAt`; hanya admin dapat membuat salinan yang sama dengan sumber berizin |

`getAfter()` pada Firestore Rules mewajibkan konsistensi transaksi: pembuatan review+lock, persetujuan+salinan publik, serta edit/withdraw+penghapusan salinan publik. Pengguna tidak dapat menyetujui sendiri, mengubah kepemilikan/revisi secara sewenang-wenang atau membuat ulasan kedua pada order yang sama. Admin tidak dapat mempublikasikan tanpa consent atau menulis ulang isi pengguna. Semua keputusan UI tetap divalidasi oleh rules; tidak bergantung pada flag atau pemeriksaan tombol. Lihat [kondisi rules](https://firebase.google.com/docs/firestore/security/rules-conditions) dan [transaksi Firestore](https://firebase.google.com/docs/firestore/manage-data/transactions).

Belum ada server/Functions baru untuk ulasan: transaksi dan rules Firestore menjadi backend otoritatif. Fitur ini tidak bergantung pada backend Drive. Flag `CERMATIFY_SERVICE_REVIEWS` default OFF dan baru tersedia setelah entry lokal menandai proyek demo. Aturan lokal disalin dari `firestore.rules` ke `pilot/firestore.rules`; jangan menerbitkan konfigurasi pilot atau build demo ke Hosting.

Untuk aktivasi publik selanjutnya, tinjau pemberitahuan privasi/Data Safety terkait publikasi ulasan, alur penghapusan akun (termasuk tiga koleksi ini), deploy rules yang telah diuji dan aktivasi app yang disengaja. Saat menangani permintaan hapus akun, operator harus menarik semua salinan publik penulis dan memproses data privat/lock mengikuti kebijakan retensi; worker Drive tidak menghapus ulasan. Tidak mengimpor contoh fiktif atau feedback pilot sebagai ulasan pengguna.

## Pengujian

- `firebase-tests/service-reviews.rules.test.js`: akun/status order, antiduplikat, nilai/batas teks, data privat, publikasi berizin, revisi, penarikan/penolakan, race dan order diarsipkan.
- `test/service_reviews_test.dart`: validasi, form default privat, consent/pending/withdraw, error mempertahankan draft, kartu responsif 320/900 px, data asli tanpa dummy, admin dapat menyetujui nilai rendah.
- `scripts/service-reviews/browser-smoke.mjs`: alur mahasiswa/admin/pengunjung/nonpeserta pada emulator. Jalankan setelah seed/build, dengan env demo dan `CERMATIFY_PLAYWRIGHT_MODULE` menunjuk instalasi Playwright. Tidak ada permintaan ke database produksi.
- Seluruh hasil aktual dan batas verifikasi dicatat di [TODO.md](../../TODO.md), dengan bukti di `build/service-reviews/`.

File inti: `lib/app/modules/service_reviews/*`, `service_review_config.dart`, integrasi riwayat order/admin/landing, `firestore.rules` dan entry/debug lokal. Field harga/saldo, rilis/signing, serta feedback pilot tidak diubah.
