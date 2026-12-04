# Todo Flutter Web Cermatify

Dokumen ini menjadi checklist utama untuk menyiapkan Cermatify versi web tanpa membuat ulang aplikasi. Kode aplikasi tetap berada di `lib/`, sedangkan `web/` digunakan untuk konfigurasi host browser dan PWA.

## Ulasan layanan — uji lokal 4 Desember 2026

- [x] Mahasiswa pemilik order selesai dapat menambah/memperbarui rating dan ulasan Cermatify. Privat secara default; izin publikasi dan nama publik diisi pengguna.
- [x] Admin meninjau ulasan berizin sebelum tampil di landing; edit/penarikan izin menghapus salinan publik secara atomik. Masukan privat pilot dan rating mentor tetap terpisah.
- [x] Rules baru 12/12, gabungan rules 55/55, seluruh Flutter 290/290, analyzer bersih; tujuh skenario browser mahasiswa/admin/pengunjung/nonpeserta lulus pada emulator. Tes form/marquee final 11/11. Detail file/bukti di [TODO.md](TODO.md) dan [panduan ulasan](scripts/service-reviews/README.md).
- [x] Profil F5 **Cermatify — Lampiran Drive lokal (50 MB, 48 jam)** mengaktifkan flag ulasan di demo lokal. Default fitur OFF pada entry biasa. Tidak deploy, build rilis, push atau mengubah data produksi.
- [ ] Sebelum publikasi: tinjau privasi/Data Safety, retensi ulasan dan penghapusan data terkait, lalu dapatkan persetujuan aktivasi produksi. Perangkat Android/iOS fisik belum diuji.

## Target rilis

Aplikasi dianggap siap dirilis ketika:

- Build web release berhasil tanpa error.
- Login, registrasi, dashboard, chat, profil, order, dan upload berjalan di browser.
- Tampilan nyaman digunakan pada mobile browser, tablet, laptop, dan desktop.
- Tidak ada credential rahasia di dalam bundle web.
- Hak akses customer, mentor, dan admin dilindungi oleh Firebase Rules atau backend.
- Deployment dapat dilakukan otomatis dan dapat diulang.

## P0 — Keamanan sebelum pengembangan lanjutan

- [ ] Rotate/revoke API secret Cloudinary yang pernah dimasukkan ke source code.
- [x] Hapus `apiSecret` Cloudinary dari seluruh kode Flutter.
- [x] Hapus signed upload yang menyimpan API secret di aplikasi klien.
- [x] Implementasikan dukungan restricted unsigned upload preset tanpa API secret.
- [ ] Buat dan batasi unsigned upload preset di dashboard Cloudinary.
- [x] Hapus log yang mencetak bearer token atau data autentikasi.
- [x] Tambahkan pola file credential lokal ke `.gitignore`.
- [x] Tambahkan draft Firestore Security Rules untuk role `customer`, `mentor`, dan `admin`.
- [x] Validasi sintaks Firestore Security Rules dengan Firebase Emulator.
- [x] Uji Firestore Security Rules menggunakan Firebase Emulator Suite.
- [x] Lindungi operasi admin melalui Firestore Rules, bukan hanya melalui tampilan atau route Flutter.

Kriteria selesai:

- Tidak ada `apiSecret`, private key, password, atau bearer token dalam source dan `build/web/main.dart.js`.
- Pengguna biasa tidak dapat membaca atau mengubah data admin melalui request langsung.

## P1 — Standarisasi Flutter dan dependency

- [x] Tentukan satu versi Flutter untuk lokal dan CI, yaitu `3.44.4`.
- [x] Tambahkan `.fvmrc` untuk mendokumentasikan versi Flutter yang wajib dipakai.
- [x] Selaraskan batas Dart SDK di `pubspec.yaml` dengan kebutuhan `pubspec.lock`.
- [x] Jalankan `flutter pub get` menggunakan versi Flutter yang telah ditetapkan.
- [x] Periksa dependency yang outdated atau tidak lagi dipakai.
- [x] Pertahankan target awal pada Flutter Web JavaScript; tunda Wasm sampai dependency kompatibel.
- [x] Upgrade toolchain Android ke Gradle `8.14`, Android Gradle Plugin `8.11.1`, dan Kotlin `2.2.20`.
- [x] Verifikasi ulang build APK debug setelah perubahan lintas platform.

Kriteria selesai:

- Mesin developer dan GitHub Actions menggunakan versi Flutter yang sama.
- `flutter pub get` menghasilkan lockfile yang konsisten.

## P1 — Refactor upload agar lintas platform

- [x] Inventarisasi seluruh penggunaan `dart:io`, `File`, dan `Image.file`.
- [x] Ganti state file dari `File`/`Rxn<File>` menjadi model upload lintas platform.
- [x] Gunakan `await XFile.readAsBytes()` untuk membaca gambar.
- [x] Gunakan `Image.memory()` untuk preview gambar yang dipilih.
- [x] Ganti `MultipartFile.fromFile()` menjadi `MultipartFile.fromBytes()`.
- [x] Gunakan nama file multipart yang dibuat dan dibersihkan aplikasi.
- [x] Hilangkan pemeriksaan `existsSync()` pada alur browser.
- [x] Tambahkan validasi MIME type gambar.
- [x] Tambahkan batas ukuran file sebesar 5 MB.
- [x] Pertahankan kompresi/resize melalui konfigurasi `image_picker`.
- [x] Sembunyikan pilihan kamera pada web dan pertahankan galeri/file picker.
- [x] Refactor upload foto profil.
- [x] Refactor upload bukti pembayaran order.
- [x] Refactor upload bukti pembayaran kuesioner.
- [x] Refactor upload bukti pembayaran Sourcelink.

Kriteria selesai:

- Tidak ada import `dart:io` yang ikut dalam alur aplikasi web.
- Semua fitur upload dapat memilih, menampilkan preview, mengunggah, dan menghapus gambar melalui browser.
- Fitur yang sama tetap berjalan pada Android/iOS.

## P1 — Firebase Web

> Pembaruan 25 Oktober 2026: pemilik melaporkan akses Firebase sudah tersedia
> kembali. Checklist Console/koneksi di bawah siap dilanjutkan; hasilnya tetap
> perlu diverifikasi dan belum dianggap lulus hanya berdasarkan kabar akses.
> Deployment Web untuk sementara tetap diizinkan tanpa App Check. Jangan
> aktifkan enforcement sebelum `FIREBASE_RECAPTCHA_SITE_KEY` dipasang kembali.

- [x] Verifikasi konfigurasi Firebase Web di `firebase_options.dart`.
- [ ] Tambahkan `localhost` ke Firebase Authorized Domains untuk development.
- [ ] Tambahkan `yuelearningcode.github.io` ke Firebase Authorized Domains.
- [x] Sambungkan `cermatify.com` ke Hosting — DNS A/TXT telah terlihat; pemeriksaan 28 Oktober 2026 berhasil mengakses halaman Flutter lewat HTTPS dengan HTTP 200. Konfigurasi Authorized Domains/App Check domain tetap diperiksa terpisah.
- [ ] Uji login customer melalui browser.
- [ ] Uji login mentor dan status verifikasinya.
- [ ] Uji login admin dan proteksi datanya.
- [ ] Uji registrasi customer dan mentor.
- [ ] Uji persistence session setelah refresh dan browser ditutup.
- [ ] Uji logout dan pastikan session benar-benar dibersihkan.
- [x] Tambahkan bootstrap Firebase App Check reCAPTCHA v3 untuk web.
- [x] Tambahkan Auth persistence `LOCAL` untuk web.
- [ ] Daftarkan reCAPTCHA v3 dan aplikasi web pada Firebase App Check Console.
- [ ] Tambahkan GitHub Actions variable `FIREBASE_RECAPTCHA_SITE_KEY`.
- [ ] Pantau metrik, lalu aktifkan enforcement App Check di Firebase Console.
- [x] Uji Firestore Rules menggunakan Firebase Emulator atau Rules Playground.

Kriteria selesai:

- Seluruh role dapat login sesuai kewenangannya.
- Refresh halaman tidak merusak session.
- Request Firestore yang tidak sah ditolak oleh server.

## P1 — Backend API dan CORS

- [x] Putuskan REST API `cermatify.my.id/api/v1` tidak lagi digunakan.
- [x] Tandai pemulihan DNS/domain tidak berlaku karena REST API tidak digunakan.
- [x] Jika tidak digunakan, hapus service, repository, dependency, dan konstanta yang menjadi dead code.
- [x] Hapus override `API_BASE_URL` dan `IMAGE_BASE_URL` yang tidak lagi diperlukan.
- [x] Tandai konfigurasi CORS API lama tidak berlaku karena tidak ada request client.
- [x] Tandai header `Authorization` dan multipart API lama tidak berlaku.
- [x] Konfirmasi preflight tidak dapat dijalankan karena domain lama berstatus NXDOMAIN.
- [x] Pastikan error upload/network aktif ditampilkan melalui snackbar kepada pengguna.

Kriteria selesai:

- Tidak ada endpoint yang mengarah ke domain mati.
- Request browser tidak gagal karena DNS, mixed content, sertifikat, atau CORS.

## P2 — Responsive layout

- [x] Tetapkan breakpoint:
  - [x] Mobile: `< 600 px`.
  - [x] Tablet: `600–1023 px`.
  - [x] Desktop: `>= 1024 px`.
- [x] Buat widget layout/shell responsif yang digunakan bersama.
- [x] Pertahankan bottom navigation pada mobile dan tablet.
- [x] Gunakan `NavigationRail` pada desktop.
- [x] Batasi lebar konten utama hingga 1440 px.
- [x] Buat jumlah kolom fitur Home mengikuti lebar layar.
- [x] Audit `Row` pada tab utama dan pastikan konten teks memakai `Expanded`/scroll yang sesuai.
- [x] Batasi lebar Chat Room dan bubble pesan pada desktop.
- [x] Batasi lebar form Paperlink, Complink, Sourcelink, dan submit Sourcelink.
- [x] Responsifkan dialog order, QR pembayaran, tombol aksi, dan daftar riwayat order.
- [x] Audit seluruh dialog pada layar pendek dan sempit.
  - [x] Dialog profil, logout, withdraw, dan status verifikasi.
  - [x] Dialog pembayaran order dan kuesioner.
  - [x] Dialog master data, bukti pembayaran admin, dan konfirmasi kuesioner.
- [x] Putuskan split view chat belum diperlukan; list dan room terpisah mempertahankan fokus serta riwayat browser.
- [x] Tambahkan hover state dan mouse cursor pada elemen interaktif.
- [x] Pastikan kontrol interaktif utama dapat digunakan dengan keyboard melalui button/`InkWell`.
- [x] Tambahkan focus indicator yang terlihat melalui theme dan kontrol Material.
- [x] Uji shell layout otomatis pada lebar 320, 375, 768, 1024, 1366, dan 1920 px.
- [ ] Uji browser zoom 80%, 100%, 150%, dan 200%.

Kriteria selesai:

- Tidak ada overflow kuning/hitam.
- Konten tetap terbaca dan navigasi nyaman pada seluruh breakpoint.
- UI desktop tidak sekadar menampilkan layout mobile yang diperlebar.

## P2 — Konfigurasi folder `web/` dan PWA

- [x] Perbarui title dan meta description final.
- [x] Tambahkan meta viewport tanpa menonaktifkan zoom browser.
- [x] Verifikasi favicon dan seluruh icon PWA memakai logo Cermatify dan ukuran yang benar.
- [x] Hapus `orientation: portrait-primary` agar desktop dan landscape didukung.
- [x] Sesuaikan `theme_color` dan `background_color` dengan brand Cermatify.
- [x] Verifikasi `manifest.json` dapat dimuat tanpa error.
- [x] Uji instalasi PWA.
- [x] Uji service worker dan pembaruan versi setelah deployment baru.
- [x] Pertahankan strategi hash URL agar kompatibel dengan GitHub Pages tanpa rewrite server.
- [x] Tetapkan fallback 404 khusus tidak diperlukan selama menggunakan hash URL.

Kriteria selesai:

- Browser tidak melaporkan error manifest, icon, atau service worker.
- Aplikasi dapat dibuka kembali setelah update deployment tanpa cache rusak.

## P2 — Routing dan navigasi b

- [x] Uji seluruh named route GetX agar unik, absolut, dan memiliki guard sesuai akses.
- [x] Uji tombol Back dan Forward browser.
- [x] Uji refresh pada halaman login, dashboard, profil, dan halaman detail.
- [x] Pastikan route yang memerlukan login memiliki route guard/middleware.
- [x] Pastikan customer atau mentor tidak dapat membuka route admin secara langsung pada lapisan UI.
- [x] Tentukan halaman login sebagai tujuan ketika session lokal tidak tersedia/kedaluwarsa.
- [x] Tambahkan halaman not-found yang sesuai.

Kriteria selesai:

- Refresh dan direct URL tidak menghasilkan halaman kosong atau 404.
- Protected route selalu memvalidasi session dan role.

## P2 — Quality gate dan testing

- [x] Selesaikan dua warning analyzer yang aktif.
- [x] Selesaikan seluruh deprecation dan info analyzer hingga `No issues found`.
- [x] Hapus `--no-fatal-warnings` dari CI setelah warning bersih.
- [x] Tetapkan quality gate `flutter analyze` harus menghasilkan nol issue.
- [x] Tambahkan unit test untuk formatter, breakpoint, route, dan middleware session.
- [ ] Tambahkan widget test untuk login, register, dan navigasi dashboard.
- [ ] Tambahkan integration test untuk alur login sampai logout.
- [ ] Tambahkan integration test untuk upload gambar.
- [ ] Tambahkan smoke test web untuk customer, mentor, dan admin.
- [ ] Uji Chrome, Edge, Firefox, dan Safari.

Kriteria selesai:

- `flutter analyze` tidak menghasilkan error atau warning.
- `flutter test` berhasil.
- Fitur kritis memiliki pengujian otomatis.

## P3 — CI/CD dan deployment

- [x] Jalankan analyze, test, dan build web pada pull request.
- [x] Pertahankan build release dengan base href `/cermatify/` selama memakai GitHub Pages repository tersebut.
- [x] Aktifkan GitHub Pages dengan source GitHub Actions.
- [x] Verifikasi permission workflow Pages tersedia pada workflow.
- [x] Putuskan environment staging belum diperlukan untuk rilis awal.
- [x] Dokumentasikan bahwa preset Cloudinary dan site key reCAPTCHA adalah public variables, bukan secrets.
- [x] Tandai deploy staging tidak diperlukan untuk rilis awal.
- [x] Jalankan smoke test deployment awal Firebase Hosting pada 25 Oktober 2026: root/aset, pengalihan legacy dan guard tamu profil/admin lulus. Uji akun nyata dan transaksi tetap mengikuti checklist penerimaan.
- [x] Dokumentasikan proses rollback.
- [ ] Selesaikan checklist penerimaan produksi dan rilis fitur penuh — Deployment live awal Firebase Hosting sudah dilakukan pada 25 Oktober 2026; autentikasi tiap role, transaksi, upload nyata, domain kustom dan App Check masih perlu diselesaikan sesuai checklist terkait.

Kriteria selesai:

- Push atau merge yang valid menghasilkan deployment yang dapat diakses.
- Deployment gagal otomatis jika analyze, test, atau build gagal.

## Checklist penerimaan akhir

- [x] Landing page tampil dengan benar.
- [x] Login dan registrasi semua role berhasil.
- [x] Session bertahan setelah refresh.
- [x] Dashboard customer berfungsi.
- [x] Dashboard mentor berfungsi.
- [x] Dashboard admin berfungsi dan terlindungi.
- [x] Chat berfungsi pada dua akun/browser berbeda.
- [x] Profil dapat dilihat dan diedit.
- [x] Upload foto profil berhasil.
- [x] Order dan upload bukti pembayaran berhasil.
- [x] Kuesioner dan upload bukti pembayaran berhasil.
- [x] Paperlink, Complink, dan Sourcelink berhasil.
- [ ] URL eksternal terbuka dengan benar.
- [x] Tidak ada error penting di browser console.
- [x] Tidak ada request gagal karena CORS atau DNS.
- [x] Tidak ada credential rahasia di bundle berdasarkan audit source dan `build/web`.
- [x] Tidak ada layout overflow pada breakpoint yang ditetapkan.
- [ ] Lighthouse accessibility dan best-practices mencapai target tim.
- [x] Build production dan deployment berhasil.

## Perintah verifikasi

Jalankan dari root proyek Flutter:

```bash
flutter pub get
flutter analyze
flutter test
flutter build web --release --base-href /cermatify/
```

Setelah build, hasil deployment berada di `build/web/`. Folder sumber `web/` tidak di-deploy sebagai aplikasi jadi tanpa melalui proses build Flutter.

## Pengembangan produk dan landing page — audit Tahap 0

Tanggal audit: 24 Oktober 2026 (Asia/Jakarta).

Bagian ini menjadi pelacak utama untuk arahan pengembangan produk pada lampiran pengguna. Nama file yang sudah ada, `TODO_WEB.md`, dipertahankan (Windows tidak membedakan kapitalisasi `todo_web.md`). Mengikuti permintaan terbaru, progres dicatat di sini; tidak membuat duplikat `docs/cermatify-improvement-checklist.md`. Checklist kesiapan web di atas tetap dipertahankan sebagai catatan sebelumnya, bukan hasil pengujian ulang pada audit ini.

### Ruang lingkup dan arti status

- [x] Kerjakan hanya Tahap 0: audit sumber dan penyusunan checklist.
- [x] Pertahankan kode aplikasi, konfigurasi produksi, data, dan mekanisme transaksi.
- [x] Selesaikan kajian/draft Tahap 1 dan catat persetujuan pemilik atas copy, urutan bagian serta implementasi awal Tahap 7 (pembuka dan tiga kartu layanan).

Status tugas: `[ ]` belum dikerjakan; `[x]` selesai. Tambahkan keterangan **Menunggu keputusan pemilik**, **Terhambat dependensi**, atau **Belum terverifikasi** bila berlaku. Tampilan yang tersedia tidak membuktikan perilaku atau layanan sudah berjalan.

Klasifikasi kemampuan pada tabel: **Implementasi tersedia** berarti jalur sumber dapat ditelusuri, bukan sudah lolos pengujian produksi; **Sebagian** berarti ada dukungan tetapi perilaku lengkap belum terpenuhi; **Placeholder** berarti konten contoh/statis tanpa bukti operasional; **Rencana** berarti implementasi belum ditemukan pada cakupan pemeriksaan. Semua kemampuan produksi di bawah belum terverifikasi melalui akun nyata.

### Tahap 0 — checklist audit

- [x] Baca aturan proyek dan identifikasi framework. Tidak ditemukan `AGENTS.md` pada root/induk yang diperiksa maupun pencarian file tersembunyi dalam proyek. Arahan lampiran menjadi batas pekerjaan.
- [x] Temukan landing page, routing, komponen, tema, dan layout terkait.
- [x] Periksa pendaftaran customer dan mentor, termasuk pintu masuk dari login.
- [x] Identifikasi implementasi Paperlink, Kuesioner, Sourcelink, serta keberadaan Complink.
- [x] Telusuri alur mentoring, chat, pembayaran, saldo, withdraw, dan dukungan jadwal yang ditemukan/tidak ditemukan.
- [x] Periksa sumber testimoni, statistik, rating, dan badge mentor pada kode.
- [x] Periksa keberadaan FAQ, syarat layanan, informasi privasi, dan bantuan.
- [x] Audit struktur responsif desktop/mobile dan baca cakupan tes yang tersedia. Pemeriksaan ini hanya berdasarkan sumber.
- [ ] Verifikasi visual desktop/mobile secara langsung — Belum terverifikasi; URL referensi tidak dapat diakses alat web dan Flutter lokal gagal dimulai.
- [x] Bedakan implementasi tersedia, sebagian, placeholder, serta rencana.
- [x] Susun checklist seluruh tahap berdasarkan audit tanpa memulai Tahap 1.
- [x] Catat keputusan bisnis yang memengaruhi implementasi dan rekomendasi urutan.

Audit sumber dan rencana selesai. Verifikasi visual/runtime tetap terbuka dan tidak menghalangi penyerahan hasil audit dengan batas tersebut.

### Temuan kondisi proyek dan bukti

Lokasi menggunakan format `path:baris`; nomor baris merujuk sumber saat audit. Tabel ini merekam kondisi awal sebelum perubahan; hasil implementasi terbaru dicatat pada bagian progres Tahap 7 di akhir dokumen.

| Area | Bukti dan kondisi aktual | Klasifikasi / implikasi |
| --- | --- | --- |
| Stack | `pubspec.yaml:1`, `.fvmrc:2`, `lib/app/routes/app_pages.dart:3`: Flutter/Dart, GetX, Firebase Auth/Firestore/App Check, Cloudinary untuk upload melalui `lib/app/data/services/media_upload_service.dart`. Versi proyek Flutter 3.44.4; batas Dart >=3.10.0 <4.0.0. | Implementasi tersedia. Versi SDK yang berhasil dijalankan belum terverifikasi. Gunakan pola GetView/controller/binding, tema dan widget yang sudah ada. |
| Landing dan navigasi | `lib/app/modules/landing/views/landing_view.dart:15`, `:132`, `:254`, `:274`, `:381`, `:765`; `lib/app/routes/app_pages.dart:61`: landing adalah route awal; CTA menuju register/login. Header hanya menyediakan Masuk. | Implementasi tersedia. Belum ada navigasi antarbagian, FAQ/kebijakan publik, atau CTA mentor langsung pada landing. Kartu layanan menjelaskan layanan tanpa alur eksplorasi mentor publik. |
| Akses layanan | `lib/app/routes/app_pages.dart:124` dan route berikutnya memakai `AuthenticatedMiddleware`, termasuk FAQ/Paperlink/Kuesioner/Sourcelink/Complink. Guard di `lib/app/routes/route_access_middleware.dart:20` mengarahkan tamu ke login. | Implementasi tersedia. Informasi detail layanan dan FAQ berada di balik login; CTA Cari Mentor publik perlu desain alur dan akses data terlebih dahulu. Guard UI tidak menggantikan rules. |
| Pendaftaran customer | `lib/app/modules/register/controllers/register_controller.dart:55`, `:309`, `:453`; `lib/app/modules/register/views/register_view.dart:16`: email/password, nama, semester wajib; kampus/jurusan tersedia, telepon opsional; Auth dibuat lalu profil Firestore disimpan. | Implementasi tersedia; registrasi nyata belum diuji. Perlu uji kegagalan penyimpanan profil setelah akun Auth terbuat karena dua operasi terpisah. |
| Pendaftaran mentor | `lib/app/modules/login/views/login_view.dart:140` mengirim argumen `mentor` ke register; `register_controller.dart:34`, `:64`, `:506`: formulir sama dengan tipe Paperlink/Complink, layanan dan LinkedIn; status awal `pending`. | Sebagian. Formulir dan status ada; kriteria kompetensi, simulasi, SLA seleksi, komisi, dan proses penolakan belum terdokumentasi sebagai prosedur operasional. |
| Verifikasi mentor | `lib/app/modules/users/controllers/users_controller.dart:105` mengubah pending/verified; `lib/app/modules/paperlink/views/list_mentor_view.dart:131` menyaring verified; `lib/app/modules/login/controllers/login_controller.dart:103` menangani pending. | Sebagian. Ada tindakan admin dan filter status. Klaim umum `Pendamping terverifikasi` pada `landing_view.dart:479` belum didukung definisi dan bukti penilaian kompetensi. Status database bukan bukti seleksi itu sendiri. |
| Paperlink | `lib/app/modules/paperlink/controllers/paperlink_controller.dart:92` mengambil kampus/jurusan/layanan; `views/list_mentor_view.dart:57` mengambil mentor; `views/detail_mentor_view.dart:59` memeriksa order progress lalu membuka chat atau dialog order. | Implementasi tersedia. Urutan sumber: login → filter → mentor → pembayaran/bukti → menunggu admin → order progress → chat. Pengajuan kebutuhan, pemilihan slot, dan hasil mentoring terstruktur belum ditemukan. |
| Chat dan sesi | `lib/app/modules/chat/controllers/chat_controller.dart:224`, `:520`, `:593`, `:656`: pesan Firestore, receipt baca, room per pasangan/order; `firestore.rules:194` mengatur akses room/pesan. | Implementasi tersedia untuk chat teks. Scheduler, kapasitas mentor, durasi sesi, video meeting, ringkasan sesi dan tindak lanjut terstruktur belum ditemukan. Jangan menjanjikannya dari keberadaan chat. |
| Kuesioner | `lib/app/modules/kuesioner/controllers/create_kuesioner_controller.dart:72`, `:123`, `:157`: order/bukti pembayaran lebih dahulu, lalu link dan kriteria responden; `kuesioner_controller.dart:97` membaca approved serta menyaring demografi. | Sebagian. Ini distribusi/pengelolaan link kuesioner, bukan otomatis survei feedback mentoring. Order dapat tersimpan sebelum formulir kuesioner selesai; perlu penanganan pengguna keluar di tengah alur. |
| Reward responden | `lib/app/modules/kuesioner/views/kuesioner_detail_view.dart:188` mencoba menambah signedBy dan saldo Rp100 dari client; `firestore.rules:61` membatasi update saldo, `:159` hanya mengizinkan admin mengubah kuesioner. | Sebagian/terhambat dependensi backend. Jalur client ini ditolak rules lokal. Tidak ditemukan verifikasi jawaban eksternal atau backend reward. Jangan menjanjikan hadiah aktif. |
| Sourcelink | `lib/app/modules/sourcelink/views/sourcelink_view.dart:361` menyimpan kriteria lalu membuka submit; `views/sourcelink_submit_view.dart:122`, `:219` membuat order dan dokumen kuesioner. | Implementasi sebagian untuk pengajuan link/kriteria responden. Copy landing `landing_view.dart:636` menyebut sumber dan komunitas; kemampuan pencarian referensi/komunitas belum ditemukan. Batas produk terhadap Kuesioner perlu diputuskan. |
| Jalur Sourcelink lain | `lib/app/modules/sourcelink/controllers/sourcelink_controller.dart` juga memiliki `createKuesioner()` yang menulis createdBy/status open; tidak ditemukan pemanggilan dari view Sourcelink yang diperiksa. | Jalur lama/tidak terhubung pada alur tersebut; skemanya berbeda dari rules create `firestore.rules:149`. Jangan memakai keberadaan metode ini sebagai bukti fitur aktif. |
| Complink | `lib/app/modules/complink/controllers/complink_controller.dart:47` membaca layanan bertipe complink; ada route, filter kompetisi, dan alur daftar mentor bersama. | Implementasi tersedia, tetapi tidak ditampilkan di tiga kartu landing. Perlu keputusan posisi produk; tidak diubah dalam audit. |
| Pembayaran dan harga | `lib/app/modules/order/controllers/order_controller.dart:23`, `:53`, `:79`; `lib/app/modules/order/views/order_dialog_view.dart`; `lib/app/modules/sourcelink/views/sourcelink_submit_view.dart:461`: gambar QRIS, upload bukti ke Cloudinary, status waiting verification, admin mengubah status. `firestore.rules:103` memvalidasi harga katalog atau kuesioner Rp25.000. | Sebagian: alur pembayaran manual, bukan konfirmasi gateway. Rp25.000 di kode dan fallback Rp100.000 (`detail_mentor_view.dart:109`) adalah temuan implementasi, bukan harga yang baru disetujui. Fallback belum tentu lolos rules katalog. |
| Saldo dan withdraw | `lib/app/modules/admin_orders/controllers/admin_orders_controller.dart:224` transaksi approval dan kredit saldo; `lib/app/modules/profile/controllers/withdraw_controller.dart:19`, `:29`; `lib/app/modules/admin_withdraw/controllers/admin_withdraw_controller.dart:110` approval/rejection. `firestore.rules:165` membatasi pengajuan untuk mentor aktif, minimum Rp50.000. | Sebagian. Approval memotong saldo secara atomik; pengajuan pending belum mereservasi saldo. Transfer nyata, bukti pencairan, rekonsiliasi/ledger belum ditemukan. Jangan menyamakan approved dengan uang sudah ditransfer. Angka minimum masih perlu konfirmasi bisnis. |
| Paket/bundling | Pencarian paket/bundle dan model order menunjukkan layanan tunggal serta price, belum menemukan katalog paket dengan jumlah/durasi sesi, masa berlaku, kuota chat/review atau bundling lintas layanan. | Rencana. Proposal paket memerlukan keputusan isi dan dampak teknis sebelum penjualan. |
| Testimoni | `lib/app/modules/landing/views/landing_view.dart:704`: dua kutipan const dengan nama generik Mahasiswa/Mentor, tanpa sumber, tanggal, consent atau hubungan transaksi. | Placeholder/belum terverifikasi. Tidak menyimpulkan palsu, tetapi tidak boleh dianggap pengalaman nyata tanpa bukti pemilik. |
| Statistik dan rating | `landing_view.dart:515`, `:523`, `:531`: angka statis 3+ layanan, 24/7 Akses web, 1 aplikasi; bukan statistik pelanggan. `list_mentor_view.dart:160` membaca rating/totalSessions dari user, default 0; `detail_mentor_view.dart:302` menampilkannya. | Belum terverifikasi. Tidak ditemukan sistem ulasan/agregasi sesi yang membuktikan rating. Label 24/7 sudah merujuk akses web, bukan jam mentor; uptime/SLA belum dibuktikan. |
| Data contoh | `lib/app/modules/kuesioner/controllers/kuesioner_controller.dart:226` mengganti daftar menjadi `dummyKuesioner` pada semua exception. `lib/app/data/dummy_mentors.dart` juga ada, tetapi bukan sumber daftar mentor Firestore yang diperiksa. | Placeholder pada fallback kuesioner berpotensi tampak seperti data nyata ketika jaringan/izin gagal. File dummy tidak otomatis berarti seluruh layanan dummy. Pisahkan opsi demografi statis dari pengalaman/transaksi contoh. |
| FAQ | `lib/app/modules/faq/controllers/faq_controller.dart:4` memuat lima jawaban statis: nama Cermat Paper, tarif mentor individual, kuesioner sebagai feedback sesi, dan klaim keamanan umum. Route FAQ memerlukan login. | Sebagian. Penjelasan feedback berbeda dari implementasi link survei/demografi; tarif individual dan keamanan menyeluruh perlu bukti/peninjauan. Belum ada FAQ kebijakan dan calon mentor yang lengkap. |
| Syarat dan privasi | `lib/app/modules/register/views/register_view.dart:557` checkbox dengan TextSpan Syarat dan Ketentuan tanpa recognizer/tautan; pencarian route/file belum menemukan halaman kebijakan publik. `lib/app/modules/kuesioner/views/data_user_kuesioner_view.dart:391` memiliki panel informasi privasi. | Sebagian. Panel privasi bukan kebijakan lengkap. Dokumen refund/pembatalan/sengketa dan batas akademik belum ditemukan. Tidak melakukan riset atau menyimpulkan status hukum/PSE. |
| Akses data pribadi | `firestore.rules:59` mengizinkan semua akun login membaca dokumen users; profil menyimpan email/telepon dan data akademik. | Temuan privasi sumber: perlu evaluasi pemisahan profil publik/privat sebelum klaim keamanan atau membuka katalog mentor publik. Rules produksi belum dibandingkan. |
| Bantuan | `lib/app/modules/profile/controllers/profile_controller.dart:35` menyediakan openAdminChat; tombol pada `profile/views/profile_view.dart:1407` menuju Chat admin. Landing tidak memiliki kontak bantuan publik. | Implementasi tersedia di area akun. Kontak pengelola, jam layanan, SLA respons dan penerima bantuan resmi belum terverifikasi. |
| Desktop/mobile | `lib/app/data/layout/app_breakpoints.dart:2`: 600/1024, lebar utama 1440. Landing memakai ResponsiveLayout, max width 1180 (`landing_view.dart:8`), hero desktop/mobile terpisah (`:298`), kartu Wrap (`:641`). Widget auth dan shell responsif sudah tersedia. | Struktur responsif tersedia. `test/landing_responsive_test.dart:19` mencakup lebar 320, 375, 600, 768, 1024, 1366, 1440, 1920. Belum menjalankan ulang tes, memeriksa seluruh scroll, zoom, keyboard, kontras, atau browser nyata. |

Dokumentasi pendukung yang diperiksa: `docs/audit-chat-transaksi-withdraw.md`, `docs/QUALITY_GATE.md`, serta checklist web lama pada file ini. Hasil tes lama yang tertulis di dokumentasi bukan hasil validasi baru. Jika dokumen lama berbeda dari sumber, temuan tabel di atas mengacu pada sumber yang diperiksa.

### Masalah prioritas dan dependensi

- **Konten yang perlu bukti sebelum publikasi ulang:** kutipan testimoni, dasar verifikasi mentor, rating/jumlah sesi, klaim keamanan FAQ. Prioritas Tahap 1, 3, 5, 6; jangan memperkuat klaim sebelum diverifikasi.
- **Ketidaksesuaian definisi produk:** copy Sourcelink, hubungan Kuesioner dengan feedback mentoring, dan posisi Complink. Selesaikan definisi di Tahap 1–2 sebelum implementasi landing.
- **Alur berisiko membingungkan:** instruksi Cara Kerja terlalu umum, informasi rinci tersembunyi di balik login, persetujuan syarat tanpa dokumen yang dapat dibuka, serta order survei dapat tercipta sebelum pengisian selesai.
- **Backlog teknis terpisah:** fallback data contoh pada error; reward ditolak rules; kegagalan parsial registrasi/order; backend/ledger, reservasi saldo dan bukti pencairan; pemisahan data profil. Ini temuan audit, bukan izin memperbaiki chat/transaksi/withdraw pada tahap konten.

### Keputusan yang sudah disepakati

- Tahap 0 dan draft Tahap 1 selesai. Pemilik menyetujui copy/urutan/bagian awal; tahap aktif adalah Tahap 7 untuk pembuka dan tiga kartu layanan.
- Progres pengembangan dicatat pada `TODO_WEB.md`; catatan sebelumnya dipertahankan.
- Gunakan komponen, tema, pola kode, dan desain proyek yang tersedia.
- Jangan mengklaim fitur tersedia dari UI saja atau mengarang testimoni, statistik, badge dan legalitas.
- Rincian paket, CTA, seleksi mentor, jadwal/pembatalan, transaksi/reward, dukungan dan pengelolaan data sudah tersedia dalam enam jawaban lanjutan. Bagian itu menjadi acuan draft terbaru; label usulan dan syarat finalisasi yang ditulis pemilik tetap berlaku.
- Tahap 1 menghasilkan draft copy untuk persetujuan sebelum penerapan; Tahap 7 dikerjakan per bagian yang dipilih.
- Tidak melakukan deploy, konfigurasi produksi, transaksi nyata atau migrasi destruktif pada audit ini.

### Ringkasan awal keputusan dari jawaban pemilik — 24 Oktober 2026

Tabel ini adalah ringkasan sepuluh jawaban awal, dipertahankan untuk riwayat. Acuan draft terkini berada pada bagian Status terkini dan enam rincian di bagian jawaban pemilik. Persetujuan arah produk/bisnis dibedakan dari status implementasi; tidak ada fitur yang ditandai selesai hanya karena keputusannya telah diberikan.

| No. | Keputusan atau arahan yang tercatat | Dampak tahap dan status implementasi |
| --- | --- | --- |
| 1 | Segmen utama mahasiswa; mahasiswa dan orang dewasa yang memiliki waktu tersedia dapat menjadi calon mentor. | Tahap 1/3: arah target sudah diberikan. Posisi publik Complink dan rincian kelayakan calon mentor masih perlu diperjelas. Tidak menganggap formulir saat ini sudah mendukung semua latar belakang. |
| 2 | Pemilik melihat Kuesioner dan Sourcelink kemungkinan sama dan meminta audit kesamaannya. | Tahap 2: audit duplikasi menjadi tindak lanjut. Belum ada persetujuan menggabungkan, menghapus, atau mengganti nama layanan. |
| 3 | Pengunjung menjelajahi landing page sampai CTA di bagian akhir. | Tahap 1/7: perjalanan publik berfokus pada landing. Tidak menyimpulkan katalog mentor publik harus dibuka atau login dihapus; label CTA final masih perlu draft. |
| 4 | Mahasiswa boleh menjadi mentor; verifikasi direncanakan melalui interview langsung. Profil sosial, LinkedIn, dan portofolio online menjadi bahan penilaian platform serta pertimbangan pengguna. | Tahap 3: metode interview dan bahan penilaian sudah diarahkan. Rubrik, bukti minimum, pihak penilai, dan alur seleksi belum lengkap. Source register saat ini menyediakan LinkedIn; Instagram/tautan sosial/portofolio tambahan belum dianggap tersedia. |
| 5 | Mentoring online maupun pertemuan langsung dimungkinkan bila lokasi mendukung. Jadwal dipilih saat memilih mentor. Durasi, kuota chat/review, dan batas layanan masuk dalam paket. Pemilik menanyakan kelayakan video call di aplikasi. | Tahap 2/4: arah pengalaman disepakati; penjadwalan, lokasi, durasi dan paket belum diimplementasikan. Video call masih pertanyaan kelayakan dan backlog teknis, bukan layanan aktif. |
| 6 | Harga final belum diputuskan. Pemilik mengizinkan saran paket dan pratinjau/thumbnail untuk dibahas sebelum harga sebenarnya diisi. | Tahap 4/7: proposal/pratinjau dapat dirancang saat bagian itu dipilih. Label harga belum ditentukan; jangan mengisi angka contoh sebagai tarif resmi atau mengaktifkan pembelian paket. |
| 7 | Pembagian pendapatan mentoring: Cermatify 25%, mentor 75%. Pendapatan layanan kuesioner dialokasikan 100% ke Cermatify selama belum ada pihak ketiga. Minimum penarikan diarahkan menjadi Rp20.000. Pembayaran, penarikan/topup direncanakan melalui gateway/bank dengan konfirmasi admin/sistem. | Tahap 3/4 dan backlog transaksi: keputusan bisnis tercatat, belum diterapkan. Kode masih mengkredit `price` penuh ke mentor dan minimum withdraw controller/rules masih Rp50.000. Provider, dasar hitung komisi, biaya gateway, dan arti selesai transfer belum ditentukan. Pembagian pendapatan bukan pernyataan laba bersih atau penghapusan biaya/reward. |
| 8 | Reward responden Rp100 tetap diinginkan. Pemilik mengusulkan token akun/klaim dengan ID reward unik dan pengecekan pernah klaim; backend dikerjakan kemudian, fokus UI terlebih dahulu. | Tahap 7/8 dan backlog reward: arah reward disetujui, mekanisme final belum dipilih. Token/popup saja tidak membuktikan respons sah atau mencegah klaim ganda; validasi dan idempotensi perlu backend. Rules saat ini tetap menolak reward dari client. |
| 9 | Testimoni/rating direncanakan dua baris, masing-masing enam entri; baris pertama bergerak kanan ke kiri, baris kedua kiri ke kanan, berulang. | Tahap 5/7/8: arah tata letak/animasi tercatat. Sumber 12 ulasan, rating asli, identitas dan izin penggunaan belum diberikan. Jangan membuat ulasan/rating palsu atau menampilkan contoh sebagai pengalaman nyata. |
| 10 | Bantuan diarahkan ke akun admin; pemilik menghendaki admin online 24/7, FAQ di landing dan dashboard, pengelolaan keamanan oleh admin, serta penyimpanan data tanpa batas waktu untuk sementara. | Tahap 6/7: arah operasional dicatat sebagai pernyataan/keinginan pemilik. Dukungan 24/7 belum diverifikasi sebagai kapasitas operasional/SLA; kebijakan keamanan, akses, retensi dan penghapusan perlu dirinci dan ditinjau sebelum klaim publik. Penanggung jawab admin tidak membuktikan keamanan data dengan sendirinya. |

Video call di dalam Cermatify memungkinkan secara teknis. Implementasinya memerlukan komponen audio/video, izin kamera dan mikrofon, kontrol akses sesi, serta dukungan backend. Pilihan infrastruktur/provider, biaya dan rincian implementasi dibahas pada tahap teknis yang dipilih nanti. Tidak menambahkan dependency atau menampilkan tombol panggilan seolah sudah berfungsi pada pencatatan keputusan ini.

### Pertanyaan audit dan jawaban asli pemilik

Jawaban asli pemilik dipertahankan di bawah untuk keterlacakan. Ringkasan keputusan di atas menjadi acuan; hanya rincian yang belum dijawab yang tetap terbuka.

1. Siapa segmen utama dan hasil bantuan akademik yang ingin ditonjolkan? Apakah Complink layanan utama publik atau layanan tambahan? = segemen utamanya mahasiswa dan orang dewasa senggang yang dapat menjadi mentor
2. Apa perbedaan resmi Kuesioner dan Sourcelink? Apakah Sourcelink memang distribusi responden, atau ada rencana sumber referensi/komunitas yang belum dikembangkan? = sepertinya sama saja jadi dapat diaudit,
3. Sejauh mana calon pengguna boleh menjelajah mentor/layanan sebelum login, dan apa CTA utama yang dipilih? = menjelajahi landing page hingga cta diakhir
4. Apa definisi mentor terverifikasi, bukti kompetensi yang diperlukan, pihak penilai dan proses seleksi/penolakan? Apakah mentor nonmahasiswa boleh mendaftar mengingat semester saat ini wajib? = mahasiswa dapat menjadi mentor juga, dan untuk memverifikasi mentor nanti ada interview langsung dengan mentornya, dan mentor saat mendaftar kan ada kolom profil mereka seperti instagram, sosmed, linkedln bahkan jika ada portofolio online yang dapat digunakan untuk bahan penilaiaan baik dari cermatifynya serta pengguna yangakan memilih mentor
5. Apakah mentoring melalui chat saja atau juga pertemuan eksternal? Tentukan durasi, jadwal, kuota chat/review, hasil sesi, batas bantuan akademik, SLA respons, reschedule dan keluhan sebelum dijanjikan. = dapat 2nya jika lokasi memungkinkan, namun jika melalui video call fitur bawaan dari cermatify apakah mungkin untuk menambahkannya?, dan untuk jadwal dipilih saat hendak memilih mentor, dan untuk sisanya seperti durasi, kuota chat/review, batasnya itu dimasukkan kedalam paket dengan harga tertentu.
6. Konfirmasikan sumber harga, termasuk angka Rp25.000 dan fallback Rp100.000 yang sudah tertulis di kode. Untuk paket, putuskan isi/jumlah sesi/masa berlaku/pengecualian terlebih dahulu; contoh Konsultasi Awal, Pendampingan Berkala, Persiapan Pengumpulan Data belum disetujui. = masih di putuskan jadi boleh berikan saran dan buat juga untuk thumbnail skrng, nanti diinput harga pasnya
7. Siapa penerima pendapatan layanan kuesioner, berapa komisi, kapan saldo boleh ditarik, siapa yang boleh withdraw, apakah minimum Rp50.000 tetap berlaku, dan bagaimana bukti transfer/refund/sengketa ditangani? = bukti transfer akan ditanagi melalui bank langsung melalui payment gateway dan admin/sistem akan memberikan konformasi progress penarikan ataupun topup, untuk persenan komisi app cermatify mengambil 25%, sisanya kepada para mentor, namun untuk kuisioner app cermatify 100% karena kami sebagai penyedia layanan tanpa campur tangan pihak ke tiga, namun jika nantinya ada pihak ke tiga baru diberi pembagiannya, untuk minimun transfer dikurangi menjadi 20rb
8. Apakah reward Rp100 untuk responden tetap diinginkan? Bagaimana bukti respons sah, anti-duplikasi, sumber dana, dan batas janji responden? Backend dibutuhkan sebelum aktivasi. = reward tetap diberikan, untuk anti duplikasi digunakan fitur token perakun yang mengisi kuisioner atau bisa saja menggunakan popup hadiah dan claim dari sana kemudian sistem akan cek jika sudh pernah claim atau tidak, dan juga id setiap reward walaupun isinya sama memiliki identitas yang berbeda untuk menghindai kecurangan, untuk backend bantu saya membuatnya nanti, untuk sekarang kerjakan fokus ui dulu
9. Adakah sumber/izin tertulis bagi dua kutipan landing dan data rating/sesi? Jika belum ada, pilih penghilangan sementara atau penggantian dengan struktur tanpa klaim pengalaman nyata pada tahap yang dipilih. ada ditambahkan saja beberapa rating nya buat dalam bentuk 2 row dan infinite scrolling nanti testimoninya, row 1 scroll kanan ke kiri, row 2 kiri ke kanan dan setiap row ada 6 testimoni atau rating
10. Siapa pengelola dan kontak bantuan publik, jam respons, dokumen kebijakan, masa simpan/penghapusan data, serta pihak peninjau kebijakan? Klaim legalitas/PSE memerlukan bukti terpisah. = untuk usernya untuk saat ni dibuat ke akun admin saja yang menanganinya, admin online 24/7 dan juga ada bagian faq nantinya di landing page dan di halaman dashboard, untuk keamanan data diatur juga oleh admin, masa simpan data untuk sekarang tidak ada batasan waktu


### Status terkini berdasarkan bagian jawaban pemilik

**Enam jawaban lanjutan sudah tersedia dan telah dibaca seluruhnya.** Bagian `jawaban pemilik` di bawah menjadi acuan draft terbaru, melengkapi dan memperbarui ringkasan awal di atas. Informasi yang sudah dijawab tidak ditandai sebagai belum diberikan dan tidak ditanyakan ulang.

**Konfirmasi terbaru, 24 Oktober 2026:** pemilik menyatakan seluruh arahan saat ini sudah dikonfirmasi, dan perubahan berikutnya akan diberitahukan. Enam jawaban menjadi arah pengembangan yang disetujui, termasuk paket Rp75.000/Rp250.000 dan komisi mentoring 15%. Label usulan/proposal pada jawaban asli dipertahankan sebagai riwayat penulisan; tidak perlu meminta persetujuan pemilik yang sama lagi. Penyiapan operasional, kesepakatan mentor, kebijakan tertulis dan implementasi tetap dilacak sebagai pekerjaan tersendiri. Prioritas implementasi pertama pada kelanjutan ini adalah navigasi landing.

| Bidang | Jawaban yang sudah tersedia | Status lanjutan |
| --- | --- | --- |
| Paket dan CTA | Konsultasi Awal: 1 × 60 menit, 3 topik chat dalam 3 hari, 1 review maksimal 5 halaman, masa berlaku 14 hari, hasil ringkasan/rekomendasi; Rp75.000. Pendampingan Terarah: 4 × 60 menit, 12 topik chat pada jam mentor, maksimal 4 review masing-masing 10 halaman, masa berlaku 30 hari, catatan progres/umpan balik/tindak lanjut; Rp250.000. CTA: Cari Mentor, Lihat Cara Kerja, Daftar sebagai Mentor. | Isi, batas, harga dan label CTA telah dikonfirmasi sebagai arah pengembangan. Kesepakatan mentor dan UI/kuota/booking/hasil sesi tetap perlu disiapkan. Hero saat ini masih memakai Lihat Layanan/Masuk; navigasi mentor sudah diterapkan. |
| Mentor | Kompetensi dan kemampuan membimbing menjadi dasar; semester 5 acuan nonwajib. Rubrik: penguasaan bidang 35%, menjelaskan 30%, komunikasi/empati 15%, integritas 15%, kesiapan 5%; usulan ambang 75/100 dan dua aspek utama masing-masing minimal 70%. Penilai admin dan penilai bidang; bukti wajib/opsional, empat status pendaftar, semester kondisional, penolakan pribadi dan usulan daftar ulang 30 hari sudah diuraikan. | Rubrik, penilai, bukti dan alur penolakan sudah tersedia sebagai draft; formulir serta proses operasional belum diterapkan. Tidak meminta rubrik dari awal lagi. |
| Jadwal dan layanan | Awal peluncuran diarahkan daring melalui pertemuan eksternal; video internal ditunda dan tatap muka belum ditawarkan. Usulan pemesanan minimal 24 jam, reschedule satu kali minimal 12 jam sebelumnya, ketentuan pembatalan/refund, masa tunggu no-show 15 menit, gangguan teknis dan kanal/waktu keluhan sudah tertulis. | Draft aturan sudah dijawab; penyusunan dokumen final dan dukungan booking/penjadwalan masih backlog. Tidak menampilkan layanan tatap muka/video internal sebagai fitur aktif. |
| Transaksi dan komisi | Komisi terbaru 15% dari harga jasa setelah diskon yang ditanggung mentor; biaya gateway terpisah, ditanggung platform selama layak. Diskon platform tidak mengurangi hak mentor. Empat jenis saldo, hak withdraw, minimum Rp20.000, pembayaran langsung per pesanan untuk awal, refund bagian belum terpakai, konfirmasi transfer dan pengembalian saldo tepat sekali sudah dijelaskan. | Dasar perhitungan, angka dan prinsip transaksi telah dikonfirmasi. Gunakan 15%; 25%/75% dipertahankan sebagai riwayat keputusan awal. Implementasi finansial, provider dan perjanjian pihak ketiga masih harus disiapkan. |
| Reward | Kriteria respons sah, sumber dana dari anggaran pemilik survei atau subsidi tercatat, validasi integrasi/manual, status Dikirim → Menunggu validasi → Disetujui/ditolak → Reward tersedia, ID respons unik, satu reward per respons sah, idempotensi, audit dan pencatatan atomik sudah ditentukan sebagai persyaratan draft. Reward Rp100 tetap acuan awal. | Prinsip validasi, sumber dana dan pencegahan reward ganda sudah dijawab; detail teknologi/integrasi dan backend masih perlu dibangun. Screenshot bukan bukti tunggal otomatis; jawaban tidak ditolak karena berbeda dari hipotesis. |
| Dukungan dan data | Usulan Senin–Sabtu 09.00–17.00 WIB, target respons awal satu hari kerja, keluhan sederhana tiga hari kerja, pembaruan kasus kompleks dua hari kerja; kanal resmi yang dipantau. Retensi mengikuti tujuan/jenis data, verifikasi mentah dibatasi, akses berdasarkan tugas, penghapusan akun dan siklus backup; tidak memakai retensi tak terbatas secara menyeluruh. | Jam, target respons dan prinsip pengelolaan data sudah dijawab. Email bantuan `cermatifycompany@gmail.com` dikonfirmasi pemilik dan dipasang pada footer tanggal 25 Oktober 2026. Durasi retensi final per jenis data dan peninjauan kebijakan masih terbuka. |

- [x] Terima dan petakan seluruh enam jawaban lanjutan, termasuk bagian 5–6 yang belum tercermin lengkap pada checklist sebelumnya.
- [x] Catat tiga nama publik yang disetujui dan implementasi awal landing/root/pratinjau ulasan yang sudah dikerjakan; pilihan bagian awal tidak perlu ditanyakan lagi.
- [x] Terima konfirmasi pemilik atas rincian dan angka pada enam jawaban — Persetujuan arah pengembangan diterima; kesepakatan operasional dan implementasi tetap harus diselesaikan sebelum layanan dinyatakan aktif.
- [x] Catat arahan 25 Oktober 2026: petunjuk langkah penggunaan ditampilkan melalui tutorial pop-up setelah login dan dapat dibuka kembali dengan tombol tanda tanya dalam lingkaran. Rincian tutorial menjadi pekerjaan aplikasi setelah login; landing cukup memberi gambaran singkat layanan.
- [x] Cantumkan alamat email bantuan publik — Pemilik mengoreksi dan mengonfirmasi `cermatifycompany@gmail.com` pada 25 Oktober 2026; footer memakai tautan email tersebut. Penulisan awal `cermatifycompany@gamil.com` digantikan oleh konfirmasi ini.
- [ ] Tetapkan durasi retensi final per jenis data dan selesaikan dokumen kebijakan untuk ditinjau — Prinsip retensi sudah tersedia.
- [ ] Terima dan verifikasi ulasan nyata serta izin publikasi bila akan dipakai sebagai bukti pengalaman — Materi terbaru yang diberikan eksplisit berupa contoh fiktif.
- [ ] Terapkan UI, proses operasional dan backend pada subtahap terkait, lalu jalankan validasi — Tidak ditandai selesai hanya karena rancangan sudah tertulis.

jawaban pemilik

**1. Detail paket dan CTA landing page**

Saya mengusulkan dua paket awal agar mudah dipahami dan dikelola.

| Komponen | Konsultasi Awal | Pendampingan Terarah |
|---|---|---|
| Cakupan | Membahas satu masalah atau kebutuhan akademik | Mendampingi satu topik dengan target yang disepakati |
| Sesi | 1 × 60 menit | 4 × 60 menit |
| Chat | Klarifikasi pembahasan selama 3 hari setelah sesi | Klarifikasi selama masa paket, pada jam layanan mentor |
| Review | 1 dokumen, maksimal 5 halaman, 1 kali umpan balik | Maksimal 4 kali review, masing-masing maksimal 10 halaman |
| Masa berlaku | 14 hari sejak pembayaran terkonfirmasi | 30 hari sejak pembayaran terkonfirmasi |
| Hasil | Ringkasan pembahasan dan rekomendasi langkah berikutnya | Catatan progres, umpan balik, dan rencana tindak lanjut |
| Harga usulan | Rp75.000 | Rp250.000 |

Kuota chat sebaiknya dihitung sebagai **topik klarifikasi**, bukan jumlah pesan: maksimal 3 topik untuk Konsultasi Awal dan 12 topik untuk Pendampingan Terarah. Topik baru di luar cakupan membutuhkan kesepakatan tambahan.

Pengecualian kedua paket:

- Tidak mencakup pengerjaan tugas, ujian, atau karya ilmiah atas nama pengguna.
- Tidak mencakup pembuatan data, referensi, atau respons kuesioner fiktif.
- Tidak menjamin nilai, kelulusan, kemenangan lomba, atau persetujuan dosen.
- Review berarti memberi komentar dan arahan, bukan menulis ulang seluruh dokumen.

**CTA utama:** “Cari Mentor”.<br>
**CTA pendukung:** “Lihat Cara Kerja”.<br>
**CTA rekrutmen:** “Daftar sebagai Mentor”.

Harga final baru dipublikasikan setelah mentor menyetujui pendapatan bersih dan cakupan pekerjaannya. Jika bidang tertentu memerlukan tarif berbeda, tampilkan harga pada profil mentor sebelum pemesanan.

**2. Seleksi mentor dan dukungan pendaftar nonmahasiswa**

Dasar kelulusan adalah **kompetensi dan kemampuan membimbing**. Semester 5 tetap menjadi acuan pengalaman bagi mahasiswa, bukan syarat mutlak.

Usulan rubrik interview:

| Aspek | Bobot | Cara menilai |
|---|---:|---|
| Penguasaan bidang | 35% | Pertanyaan dan studi kasus sesuai bidang |
| Kemampuan menjelaskan | 30% | Simulasi mengajar sekitar 10 menit |
| Komunikasi dan empati | 15% | Cara menanggapi pengguna yang kesulitan |
| Integritas akademik | 15% | Respons terhadap permintaan joki atau manipulasi data |
| Kesiapan operasional | 5% | Jadwal, koneksi, dan komitmen layanan |

Usulan ambang kelulusan adalah **75/100**, dengan syarat penguasaan bidang dan kemampuan menjelaskan masing-masing minimal 70% dari nilai aspek tersebut. Kesediaan melakukan kecurangan akademik menjadi alasan penolakan meskipun total nilai memenuhi ambang.

Penilai terdiri dari admin untuk administrasi dan penilai yang memahami bidang untuk kompetensi. Pada tahap awal, satu orang dapat merangkap jika kompeten; kasus meragukan perlu penilaian kedua.

Bukti wajib:

- Identitas dan status yang diverifikasi secara proporsional.
- Minimal satu bukti kompetensi relevan: portofolio, pengalaman, sertifikat, publikasi, atau karya.
- Persetujuan kode etik dan ketentuan mentor.

Bukti opsional meliputi transkrip, penghargaan, dan rekomendasi. Tidak semua bidang harus mewajibkan sertifikat.

Formulir menyediakan status **mahasiswa, lulusan, dosen/pengajar, dan praktisi/profesional**. Kolom semester hanya muncul untuk mahasiswa; pendaftar lain mengisi pengalaman relevan.

Penolakan disampaikan secara pribadi dengan kategori alasan dan saran perbaikan. Usulan pendaftaran ulang: setelah 30 hari dengan bukti peningkatan. Dugaan pemalsuan atau pelanggaran serius ditinjau terpisah.

**3. Jadwal, lokasi, pembatalan, no-show, dan video call**

Untuk peluncuran awal, saya menyarankan **mentoring daring menggunakan layanan pertemuan eksternal**. Video call internal masuk pengembangan berikutnya setelah kebutuhan dan biaya operasionalnya terbukti.

| Kondisi | Usulan aturan |
|---|---|
| Pemesanan | Minimal 24 jam sebelum sesi dan mengikuti ketersediaan mentor |
| Zona waktu | Ditampilkan secara eksplisit, termasuk pada konfirmasi |
| Reschedule oleh pengguna | Maksimal 1 kali per sesi, diajukan minimal 12 jam sebelumnya |
| Pembatalan ≥24 jam | Pengguna dapat memilih pengembalian biaya layanan yang belum digunakan atau penjadwalan ulang |
| Pembatalan <24 jam | Tidak otomatis mendapat refund; pengecualian ditinjau berdasarkan bukti |
| Mentor membatalkan/tidak hadir | Pengguna memilih jadwal pengganti atau refund sesi tersebut |
| Pengguna tidak hadir | Masa tunggu 15 menit; sesi dapat dihitung terpakai jika mentor terbukti hadir |
| Gangguan teknis | Dinilai berdasarkan durasi yang hilang dan bukti, lalu diberikan penggantian waktu atau sesi |
| Keluhan | Diajukan melalui kanal resmi, idealnya maksimal 2 × 24 jam setelah sesi |

Batas keluhan tersebut digunakan untuk mempercepat penanganan operasional, bukan menghapus hak pengguna atas masalah yang baru diketahui kemudian.

Pertemuan tatap muka sebaiknya belum ditawarkan sampai aturan lokasi, keselamatan, biaya perjalanan, dan tanggung jawabnya tersedia.

Sebelum membangun video call internal, buat estimasi peserta bersamaan, durasi pemakaian, biaya penyedia media, pemeliharaan, serta dukungan teknis. **Jangan menetapkan anggaran hanya berdasarkan biaya pembuatan fitur.**

**4. Komisi, gateway, withdraw, refund, dan topup**

Usulan komisi platform adalah **15% dari harga jasa setelah diskon yang ditanggung mentor**. Biaya gateway dicatat terpisah dan ditanggung platform pada tahap awal, selama hasil perhitungan biaya memungkinkan.

Contoh:

| Komponen | Nilai |
|---|---:|
| Harga jasa | Rp100.000 |
| Komisi platform 15% | Rp15.000 |
| Hak mentor | Rp85.000 |
| Biaya gateway | Mengurangi bagian platform sesuai biaya aktual |

Diskon yang dibiayai Cermatify tidak mengurangi hak mentor. Dasar perhitungan wajib tercatat per transaksi.

Aturan saldo yang disarankan:

- **Saldo tertunda:** pembayaran diterima, tetapi layanan belum selesai atau masih dalam masa pemeriksaan.
- **Saldo tersedia:** hak pendapatan yang sudah dapat ditarik.
- **Saldo ditahan:** terkait sengketa atau pemeriksaan.
- **Saldo dalam pencairan:** sudah dipesan untuk transfer sehingga tidak dapat ditarik lagi.

Withdraw hanya diberikan kepada pihak yang memang memiliki **hak pendapatan yang terverifikasi**, seperti mentor dan—jika fiturnya aktif—penerima reward responden. Akun mahasiswa tidak otomatis berhak withdraw hanya karena memiliki saldo pembayaran.

Minimum penarikan tetap **Rp20.000**. Minimum topup merupakan keputusan terpisah. Untuk tahap awal, saya menyarankan **pembayaran langsung per pesanan**, sehingga fitur topup tidak perlu dipaksakan. Jika topup sudah menjadi bagian penting aplikasi, batasnya ditentukan dari biaya gateway dan kebutuhan pembelian terkecil.

Refund paket dihitung berdasarkan layanan yang belum digunakan dan pembagian nilai sesi yang diberitahukan sejak pembelian. Dana transaksi yang disengketakan ditahan sementara; pendapatan lain yang tidak terkait tetap dapat diproses.

Pencairan hanya berstatus **berhasil setelah penyedia transfer mengonfirmasinya**, bukan saat tombol withdraw ditekan. Transfer gagal harus mengembalikan saldo tepat satu kali; transfer dengan status belum pasti harus direkonsiliasi sebelum dicoba ulang.

Skema pihak ketiga untuk kuesioner belum diaktifkan sebelum ada perjanjian mengenai biaya, validasi, akses data, dan penanganan kegagalan.

**5. Respons sah, reward, validasi eksternal, dan idempotensi**

Respons dinyatakan sah jika:

- Berasal dari responden yang sesuai kriteria.
- Memiliki persetujuan yang diperlukan.
- Memenuhi kelengkapan pertanyaan wajib.
- Tidak merupakan duplikat atau indikasi penyalahgunaan.
- Lolos aturan kualitas yang sudah diberitahukan sebelum pengisian.

**Jawaban tidak boleh ditolak hanya karena tidak mendukung hipotesis atau keinginan peneliti.** Durasi pengisian yang singkat cukup menjadi sinyal pemeriksaan, bukan alasan penolakan otomatis.

Usulan alur reward:

**Dikirim → Menunggu validasi → Disetujui/ditolak → Reward tersedia.**

Sumber dana reward harus berasal dari anggaran pemilik kuesioner yang sudah dibayar atau subsidi promosi Cermatify yang tercatat. Jangan menjanjikan reward sebelum dananya tersedia.

Untuk formulir eksternal:

- Jika tersedia integrasi yang dapat memverifikasi respons, gunakan identitas respons dari penyedia dan token peserta.
- Jika belum tersedia, gunakan pemeriksaan manual yang dijelaskan kepada responden.
- Screenshot bukan bukti tunggal yang cukup untuk persetujuan otomatis.

Ketentuan backend yang dapat ditetapkan sekarang:

| Kebutuhan | Aturan |
|---|---|
| Identitas respons | Satu ID internal unik untuk setiap respons |
| Hak reward | Satu pemberian reward untuk satu respons yang disetujui |
| Pencegahan duplikasi | Batas unik berdasarkan identitas peserta dan aturan kampanye |
| Idempotensi | Permintaan ulang untuk transaksi yang sama menghasilkan hasil yang sama, tanpa menambah saldo lagi |
| Audit | Perubahan status menyimpan waktu, alasan, dan pelakunya |

Backend harus memverifikasi status dan mencatat pemberian reward secara atomik. Detail teknologi boleh dipilih kemudian, tetapi prinsip **satu respons sah menghasilkan maksimal satu reward** harus menjadi persyaratan wajib.

**6. Kapasitas admin, SLA, kontak, dan pengelolaan data**

Jangan menjanjikan admin 24/7 sebelum ada personel dan pembagian shift. Untuk tahap awal:

| Komponen | Usulan |
|---|---|
| Akses aplikasi | Dapat diakses setiap saat, dengan kemungkinan pemeliharaan |
| Jam dukungan | Senin–Sabtu, 09.00–17.00 WIB |
| Target respons awal | Maksimal 1 hari kerja |
| Pemeriksaan keluhan sederhana | Target maksimal 3 hari kerja |
| Kasus kompleks | Berikan pembaruan progres maksimal setiap 2 hari kerja |
| Kontak | Email bantuan dan kanal resmi yang benar-benar dipantau |

SLA respons awal berbeda dari waktu penyelesaian. Kasus yang melibatkan bank, gateway, atau sengketa tidak boleh dijanjikan selesai sebelum pemeriksaannya tuntas.

Untuk data, saya menyarankan **tidak menerapkan penyimpanan tak terbatas secara menyeluruh**. Susun jadwal retensi berdasarkan tujuan dan jenis data:

- Dokumen akademik disimpan selama diperlukan untuk layanan dan periode penanganan keluhan yang ditetapkan.
- Dokumen verifikasi mentah dibatasi aksesnya dan dihapus ketika tidak lagi diperlukan; hasil verifikasinya dapat dicatat terpisah.
- Data transaksi mengikuti kebutuhan pencatatan dan ketentuan yang berlaku.
- Penghapusan akun memiliki prosedur yang menjelaskan data yang dihapus, dianonimkan, atau masih harus disimpan.
- Penghapusan juga mencakup siklus backup yang terdokumentasi.

Akses diberikan berdasarkan tugas: mentor hanya mengakses bahan mentee terkait, admin transaksi mengakses informasi pembayaran yang diperlukan, dan dokumen verifikasi dibatasi untuk petugas berwenang.

**Jangka retensi final serta kebijakan privasi perlu ditinjau sebelum dipublikasikan.** Preferensi menyimpan data selamanya belum cukup menjadi dasar penetapan kebijakan.

Keenam jawaban ini dapat dimasukkan sebagai **proposal keputusan pemilik**. Checklist baru ditandai selesai setelah angkanya disetujui, kebijakannya tertulis, dan implementasi aplikasi sudah sesuai.

### Backlog berdasarkan arahan baru ? diperbarui 2 November 2026

Status di bawah membedakan audit/rancangan, kode lokal, dan aktivasi produksi. Situs cermatify.com sudah online; perubahan pada kelanjutan ini belum dideploy. Jawaban asli pemilik tetap dipertahankan.

- [x] Audit khusus kesamaan Kuesioner dan Sourcelink, termasuk UI, penyimpanan, pembayaran, dan alur responden. Hasil dan proposal satu pintu Cermat Kuesioner: [audit alur kuesioner](docs/QUESTIONNAIRE_FLOW_AUDIT.md). Konsolidasi skema/route seluruhnya belum selesai.
- [x] Susun draft copy landing dan CTA (Tahap 1); persetujuan pemilik sudah diterima pada 24 Oktober 2026.
- [x] Susun rancangan UI pemilihan jadwal, metode daring, profil sosial/portofolio dan interview beserta status loading/error dan kebutuhan backend: [rancangan UI](docs/BACKLOG_UI_DESIGN.md). Ini spesifikasi layar, bukan kalender/interview aktif. Pilihan lokasi/tatap muka dikeluarkan sesuai jawaban lanjutan.
- [ ] Implementasikan slot/reservasi jadwal, pendaftaran mentor nonmahasiswa, bukti portofolio dan workflow interview dengan akses privat/publik serta tes backend.
- [x] Terima rancangan dua paket, kuota dan harga usulan dari jawaban pemilik; penyiapan pratinjau/implementasi serta harga final dilacak sebagai pekerjaan berikutnya.
- [x] Rancang dua baris testimoni berlawanan arah, enam entri tiap baris, reduced motion dan jeda saat hover/fokus/manual. Widget dan tes sudah tersedia; konten fiktif berlabel contoh hanya muncul pada debug.
- [ ] Lengkapi sumber asli dan izin publikasi 12 ulasan sebelum bagian testimoni ditayangkan pada release. Jangan memakai contoh sebagai pengalaman nyata atau menduplikasi kutipan menjadi 12 pengalaman berbeda.
- [x] Susun FAQ landing dan dashboard serta bantuan admin sesuai fitur tersedia. Konten bersama: 8 topik publik dan 14 topik dashboard; email terkonfirmasi, jam dukungan, usia 18+, pertemuan eksternal, batas reward dan pembayaran. Hapus penjelasan lama bahwa kuesioner adalah feedback mentoring.
- [x] Rancang UI reward/klaim, status pembayaran/withdraw dan empat saldo: [rancangan UI](docs/BACKLOG_UI_DESIGN.md). Detail kuesioner kini menyatakan reward/pendaftaran baru belum tersedia dan tidak menulis saldo klien. Status klaim/pencairan lengkap masih perlu data backend nyata.
- [ ] Bangun/aktifkan keseluruhan gateway/ledger, empat status saldo, konfirmasi transfer, minimum withdraw Rp20.000 dan reward atomik. Kode Play/ledger/komisi 15%/reservasi minimum Rp20.000 sudah dikerjakan pada tahap sebelumnya, tetapi backend produksi, saldo ditahan per kasus, rekonsiliasi, reward dan audit saldo legacy belum selesai. Pertahankan 25%/75% hanya sebagai riwayat awal. Spark tetap dipertahankan tanpa mengaktifkan biaya.
- [x] Terapkan arah pertemuan daring eksternal pada FAQ dan informasi detail mentor. Pemilihan jadwal otomatis, tatap muka dan video internal tidak dijanjikan tersedia; evaluasi video internal menjadi tahap lanjutan berdasarkan kebutuhan/biaya.

### Progres pencatatan jawaban

- [x] Baca seluruh sepuluh jawaban pemilik dan pertahankan teks aslinya.
- [x] Perbarui daftar keputusan tanpa menandai implementasi fitur selesai.
- [x] Cocokkan arah baru dengan `pubspec.yaml`, register mentor, controller order/kuesioner, controller withdraw dan `firestore.rules`; tidak mengubah kode/rules.
- [x] Petakan dampak ke tahap konten, UI, dan backend; pertahankan batas pengerjaan per tahap.
- [x] Susun draft Tahap 1 berdasarkan proposal dan klarifikasi terbaru; lihat `docs/landing-page-proposal-review.md`. Copy/urutan/bagian awal sudah disetujui dan implementasi Tahap 7 dimulai.

### Hasil validasi Tahap 0

- [x] Baca lampiran UTF-8, inventarisasi file, telusuri route/controller/view/rules dan cocokkan temuan dengan lokasi kode.
- [x] Periksa status awal Git: bersih sebelum pencatatan audit.
- [x] Periksa keberadaan tes responsif dan quality gate tanpa mengubah tes/kode.
- [x] Validasi dokumentasi: `git diff --check` lulus; hanya `TODO_WEB.md` berubah; seluruh 86 butir checklist Tahap 1–9 dari lampiran tercatat, belum ditandai selesai.
- [ ] Buka dan evaluasi landing terdeploy — Belum terverifikasi. Percobaan membuka `https://yuelearningcode.github.io/cermatify/#/landing` melalui alat web gagal (URL tidak dapat diakses); tidak menyimpulkan situs mati atau menyamakan source lokal dengan versi terdeploy.
- [ ] Jalankan tes Flutter/analyzer/build — Terhambat dependensi lingkungan. Flutter tidak tersedia pada PATH; SDK ditemukan di `E:/develop/flutter`. Percobaan `E:/develop/flutter/bin/flutter.bat --version` gagal dengan Git dubious ownership dan Unable to determine engine version. Tidak mengubah global Git safe.directory, memasang SDK/dependency, atau mengklaim tes lulus.
- [ ] Uji E2E akun, dua browser, upload Cloudinary, rules terdeploy, pembayaran, dan withdraw — Belum terverifikasi; tidak menggunakan akun/data produksi atau transaksi nyata.
- [ ] Uji visual, zoom, keyboard dan screen reader — Belum terverifikasi; struktur sumber/tes yang tersedia tidak membuktikan hasil uji browser.

### Rekomendasi urutan berikutnya

Rekomendasi setelah pemilik memilih tahap: **1 → 2 → 3 → 4 (bila paket diperlukan) → 5 → 6 → 7 per bagian → 8 → 9**. Definisi tiga layanan dan Complink menjadi dasar copy; mekanisme mentoring/mentor/paket menentukan janji yang boleh ditampilkan; bukti kepercayaan dan kebijakan harus siap sebelum publikasi bagian terkait. Setelah akses SDK pulih, tutup pemeriksaan visual/runtime yang masih terbuka. Tidak melanjutkan Tahap 1 secara otomatis.

### Checklist tahap lanjutan dari arahan pemilik

Tahap 1 telah menghasilkan draft berdasarkan permintaan kajian proposal dan saran landing. Checklist Tahap 2–9 tetap belum dieksekusi sebagai tahap pengembangan; pembacaan pendukung tidak berarti seluruh tahap tersebut selesai. Copy dan bagian implementasi harus disetujui sebelum Tahap 7. Arahan awal tetap menjadi acuan dengan keputusan terbaru dicatat terpisah.

### Tahap 1 — TENTUKAN POSISI PRODUK DAN DAYA JUAL

Prasyarat:
Hasil audit Tahap 0 sudah tersedia.

Checklist:

- [x] Identifikasi target pengguna utama berdasarkan project.

- [x] Rumuskan masalah utama yang diselesaikan Cermatify.

- [x] Usulkan pesan utama landing page yang lebih konkret.

- [x] Jelaskan Paperlink, Kuesioner, dan Sourcelink menggunakan bahasa yang mudah dipahami.

- [x] Pilih 3–4 manfaat utama yang didukung fitur aktual.

- [x] Petakan setiap klaim dengan bukti atau fitur pendukungnya.

- [x] Tinjau klaim “pendamping terverifikasi” dan “24/7”.

- [x] Susun draft headline, deskripsi, dan CTA.

Arahan:

- Fokus pada manfaat pengguna.

- Jangan mengklaim paling unggul tanpa bukti.

- Bedakan akses aplikasi 24/7 dengan ketersediaan mentor.

- Integrasi layanan hanya boleh diklaim sesuai kemampuan aplikasi.

- Gunakan CTA yang menjelaskan tindakan, misalnya “Cari Mentor” jika alurnya tersedia.

Output:
Draft copy dan daftar klaim yang dapat digunakan.
Tunggu persetujuan copy sebelum menerapkannya.

Draft dan bukti: [kajian proposal serta usulan landing](docs/landing-page-proposal-review.md). Checklist di atas menandai penyusunan draft selesai; persetujuan copy telah diterima terpisah dan implementasi dicatat pada Tahap 7.

- [x] Pemilik menyetujui draft copy, urutan bagian dan implementasi awal pembuka/tiga kartu layanan pada 24 Oktober 2026.


### Tahap 2 — PERJELAS ALUR LAYANAN DAN MENTORING

Checklist:

- [ ] Petakan alur aktual masing-masing layanan.

- [ ] Identifikasi informasi yang diperlukan sebelum pengguna memesan.

- [ ] Jelaskan proses memilih mentor dan paket.

- [ ] Jelaskan pengajuan kebutuhan, jadwal, dan konfirmasi.

- [ ] Pastikan urutan pembayaran sesuai implementasi.

- [ ] Jelaskan media pertemuan dan durasi sesi.

- [ ] Jelaskan kegiatan sebelum, selama, dan sesudah mentoring.

- [ ] Tentukan informasi ringkasan sesi dan tindak lanjut yang memang tersedia.

- [ ] Identifikasi aturan penjadwalan ulang, pembatalan, dan keluhan yang belum diputuskan.

- [ ] Susun gambaran singkat Cara Kerja di landing; tempatkan petunjuk penggunaan rinci per layanan pada tutorial pop-up setelah login sesuai arahan 25 Oktober 2026.

Arahan:

- Jangan memaksakan semua layanan menggunakan alur mentoring.

- Jangan menjanjikan jaminan nilai, kelulusan, atau persetujuan dosen.

- Jika memakai video meeting eksternal, jelaskan dengan benar.

- Jika ada kebutuhan fitur baru, catat sebagai backlog terpisah.

Kriteria selesai:
Pengunjung dapat menjelaskan langkah penggunaan serta hasil layanan tanpa perlu menebak.


### Tahap 3 — RANCANG INFORMASI DAN PROSEDUR MENTOR

Checklist:

- [ ] Audit proses pendaftaran mentor yang sudah ada.

- [ ] Usulkan kriteria kompetensi sesuai bidang.

- [ ] Tentukan bukti kompetensi yang relevan dan proporsional.

- [ ] Usulkan proses pemeriksaan profil dan simulasi mentoring.

- [ ] Definisikan arti badge “terverifikasi”.

- [ ] Jelaskan tanggung jawab serta kode etik mentor.

- [ ] Susun manfaat bergabung berdasarkan dukungan platform yang tersedia.

- [ ] Jelaskan pengaturan jadwal, kapasitas, dan harga sesuai fitur aktual.

- [ ] Catat keputusan komisi, pencairan, pembatalan, dan sengketa.

- [ ] Susun konten ringkas “Gabung sebagai Mentor”.

- [ ] Susun informasi lengkap untuk halaman pendaftaran mentor.

- [ ] Susun FAQ khusus mentor.

Arahan:

- Jangan menjanjikan jumlah mentee atau pendapatan.

- Jangan memasang badge verifikasi sebelum ada proses verifikasi.

- Jangan mengubah mekanisme withdraw pada tahap penulisan konten.

Kriteria selesai:
Calon mentor memahami persyaratan, proses seleksi, tanggung jawab, manfaat, dan ketentuan pendapatannya.


### Tahap 4 — SUSUN USULAN PAKET DAN BUNDLING

Checklist:

- [ ] Periksa apakah aplikasi sudah mendukung paket.

- [ ] Identifikasi kebutuhan pengguna yang cocok dijadikan paket.

- [ ] Usulkan sedikit pilihan paket agar mudah dibandingkan.

- [ ] Jelaskan isi, jumlah sesi, durasi, hasil, masa berlaku, dan pengecualian.

- [ ] Tentukan batas chat dan review dokumen jika ditawarkan.

- [ ] Periksa kelayakan menggabungkan layanan.

- [ ] Petakan dampaknya pada pemesanan dan pembayaran.

- [ ] Pisahkan keputusan bisnis dari kebutuhan teknis.

Contoh untuk dibahas:

- Konsultasi Awal.

- Pendampingan Berkala.

- Persiapan Pengumpulan Data.

Arahan:

- Contoh tersebut bukan paket yang sudah disetujui.

- Jangan menentukan harga, diskon, atau komisi secara sepihak.

- Hindari “unlimited” dan “sampai selesai” tanpa batas yang jelas.

- Dukungan responden tidak boleh menjanjikan jawaban atau hasil penelitian tertentu.

Output awal:
Proposal paket dan dampak implementasi.
Jangan mengaktifkan penjualan paket sebelum isinya disetujui.


### Tahap 5 — PERKUAT TESTIMONI DAN BUKTI KEPERCAYAAN

Checklist:

- [ ] Periksa apakah testimoni sekarang nyata atau placeholder.

- [ ] Periksa izin penggunaan identitas dan isi testimoni.

- [ ] Prioritaskan cerita dengan masalah awal, layanan, dan manfaat spesifik.

- [ ] Tampilkan identitas sesuai izin, termasuk opsi penyamaran.

- [ ] Tambahkan periode pengalaman jika datanya tersedia.

- [ ] Tentukan dasar label “ulasan terverifikasi”.

- [ ] Perbaiki penempatan dan keterbacaan testimoni.

- [ ] Pastikan statistik memiliki sumber data yang sah.

Arahan:

- Jangan mengarang nama, kutipan, foto, rating, atau statistik.

- Jika data belum ada, buat struktur komponennya dan catat kebutuhan konten.

- Jangan menampilkan data contoh sebagai pengalaman pengguna nyata.

Kriteria selesai:
Bukti kepercayaan dapat ditelusuri dan ditampilkan secara jujur.


### Tahap 6 — SUSUN BATAS AKADEMIK DAN INFORMASI KEBIJAKAN

Checklist:

- [ ] Audit kebijakan yang sudah tersedia.

- [ ] Susun draft batas layanan akademik.

- [ ] Bedakan bantuan belajar dengan pengerjaan atas nama pengguna.

- [ ] Jelaskan larangan data, referensi, dan respons kuesioner fiktif.

- [ ] Jelaskan bahwa aturan kampus dan tugas tetap berlaku.

- [ ] Tinjau kebutuhan privasi untuk akun, dokumen, chat, dan data responden.

- [ ] Periksa kebijakan pembatalan, refund, keluhan, dan sengketa.

- [ ] Identifikasi informasi pengelola yang dapat ditampilkan.

- [ ] Catat kebutuhan pemeriksaan legalitas usaha dan PSE.

- [ ] Cantumkan sumber resmi dan tanggal pemeriksaan jika melakukan riset hukum.

Arahan:

- Draft kebijakan perlu ditinjau pemilik dan pihak yang kompeten sebelum dipublikasikan.

- Jangan menyimpulkan Cermatify sudah legal hanya dari keberadaan dokumen kebijakan.

- Jangan menambahkan nomor izin atau klaim kepatuhan tanpa bukti.

- Jangan mengumpulkan dokumen pribadi tambahan tanpa kebutuhan yang jelas.

Output:
Draft kebijakan dan daftar hal yang masih perlu diverifikasi.


### Tahap 7 — IMPLEMENTASI LANDING PAGE

Prasyarat:
Konten, alur, dan keputusan yang relevan sudah disetujui.

Checklist:

- [x] Perbarui navigasi sesuai bagian yang tersedia — Layanan, Cara Kerja dan FAQ menggulir ke bagian publik; Jadi Mentor membuka register dengan peran mentor; Masuk/Daftar tersedia; logo kembali ke awal; menu ringkas untuk HP/tablet.

- [x] Terapkan headline, deskripsi, dan CTA pembuka yang disepakati; CTA penutup diperbarui pada 25 Oktober 2026 dengan pilihan pengguna, mentor dan masuk.

- [x] Perjelas nama dan manfaat Cermat Paper, Cermat Competition dan Cermat Kuesioner pada landing.

- [ ] Tambahkan alasan memilih Cermatify yang dapat dibuktikan.

- [ ] Terapkan gambaran singkat layanan di landing; tutorial langkah penggunaan per layanan dikerjakan di dalam aplikasi setelah login, dengan tombol bantuan untuk membuka ulang.

- [ ] Tambahkan informasi mentor dan paket jika sudah siap.

- [ ] Perkuat testimoni berdasarkan data nyata.

- [ ] Tambahkan bagian ajakan bergabung sebagai mentor — Aksi Jadi Mentor pada navigasi sudah tersedia; bagian penjelasan mentor belum dibuat.

- [x] Tambahkan FAQ dasar publik untuk pengguna dan calon mentor — Enam pertanyaan tersedia dan dapat dibuka tanpa login. Rincian paket, jadwal dan kebijakan diperluas mengikuti implementasi layanan berikutnya.

- [x] Tambahkan footer berisi identitas Cermatify, navigasi bagian, FAQ, email bantuan yang dikonfirmasi, jam bantuan dan tombol kembali ke atas.

- [ ] Tambahkan tautan kebijakan setelah dokumen publiknya tersedia dan ditinjau; dokumen kebijakan belum diimplementasikan pada perubahan CTA/footer ini.

- [ ] Periksa seluruh tombol, tautan, dan navigasi.

- [ ] Hindari bagian kosong atau informasi placeholder pada tampilan publik.

Arahan:
Kerjakan per bagian yang saya pilih. Jangan merombak seluruh landing page dalam satu langkah.


### Tahap 8 — PENINGKATAN UX DAN AKSESIBILITAS

Checklist:

- [ ] Periksa layout desktop dan mobile.

- [ ] Pastikan tidak ada konten terpotong atau overflow.

- [ ] Periksa ukuran teks, kontras, dan tombol.

- [ ] Periksa navigasi keyboard dan label aksesibilitas.

- [ ] Gunakan istilah dan CTA yang konsisten.

- [ ] Tinjau apakah informasi layanan dapat dilihat sebelum login.

- [ ] Perjelas label formulir serta pesan validasi.

- [ ] Periksa loading, empty state, error state, dan status berhasil.

- [ ] Periksa apakah notifikasi mencerminkan kondisi nyata.

- [ ] Uji alur pengguna baru sampai tindakan utama.

Arahan:
Pisahkan masalah chat, transaksi, atau dashboard yang lebih besar menjadi backlog tersendiri jika berada di luar tahap aktif.


### Tahap 9 — VALIDASI DAN EVALUASI

Checklist:

- [ ] Jalankan build, lint, atau pemeriksaan project yang relevan.

- [ ] Uji CTA dan routing yang berubah.

- [ ] Uji alur pada ukuran layar yang representatif.

- [ ] Pastikan konten sesuai fitur aktual.

- [ ] Pastikan tidak ada klaim atau data contoh yang menyesatkan.

- [ ] Siapkan skenario uji untuk calon pengguna.

- [ ] Catat hasil pengujian nyata bila tersedia.

- [ ] Perbarui checklist dan daftar masalah tersisa.

Contoh tugas uji pengguna:

- Temukan layanan yang sesuai kebutuhanmu.

- Pilih mentor dan jelaskan alasanmu.

- Jelaskan isi dan batas paket.

- Temukan aturan pembatalan.

- Jelaskan bantuan akademik yang diperbolehkan.

Jangan mengarang hasil uji pengguna.

### Format laporan dan pembaruan progres

Pada setiap tahap/subtahap berikutnya, catat:

1. Tahap yang dipilih pemilik dan dikerjakan.
2. Temuan atau perubahan beserta bukti.
3. File yang diperiksa atau diubah.
4. Validasi yang dilakukan, hasil dan batasnya.
5. Keputusan yang masih diperlukan.
6. Status checklist dan rekomendasi berikutnya.

Tandai `[x]` hanya setelah perilaku yang dijanjikan tersedia dan validasi yang relevan selesai. Catat tugas yang menunggu pemilik, dependensi, atau verifikasi secara eksplisit. Audit Tahap 0 ini hanya mengubah dokumentasi; tahap lanjutan belum dimulai.

## Pemulihan lingkungan Flutter setelah instal ulang Windows

Tanggal: 24 Oktober 2026. Lingkup: menyiapkan toolchain lokal untuk proyek, terpisah dari Tahap 1–9 pengembangan produk. Tahap produk berikutnya belum dimulai.

### Progres setup

- [x] Gunakan Flutter 3.44.4 yang sudah ada di `E:/develop/flutter`, sesuai `.fvmrc`; Dart 3.12.2 disertakan SDK.
- [x] Pulihkan akses Git SDK dengan pengecualian `safe.directory` khusus `E:/develop/flutter` (tanpa wildcard).
- [x] Tambahkan Flutter, Java, Android platform-tools, command-line tools, dan emulator ke PATH pengguna.
- [x] Gunakan Android SDK yang sudah ada di `E:/android` dan Android Studio di `E:/Android Studio`.
- [x] Pasang Temurin JDK 21.0.12.1+1 di `E:/develop/jdk-21/jdk-21.0.12.1+1`; SHA-256 arsip cocok dengan metadata API resmi Adoptium.
- [x] Atur `JAVA_HOME`, `ANDROID_HOME`, `ANDROID_AVD_HOME` pengguna dan konfigurasi Flutter untuk SDK/Android Studio/JDK.
- [x] Perbaiki `android/local.properties` yang masih menunjuk profil Windows lama; file ini lokal dan diabaikan Git.
- [x] Verifikasi Android platform 36, build-tools 35.0.0/36.0.0, platform-tools, NDK 28.2.13676358 dan CMake 3.22.1 tersedia.
- [x] Pin command-line tools 22.0 pada `E:/android/cmdline-tools/22.0` agar pemeriksaan lisensi Flutter 3.44.4 tetap kompatibel. Tools 23 memakai CLI baru yang tidak lagi mengeluarkan hasil `--licenses` yang dipahami Flutter versi proyek; salinannya disimpan di `E:/develop/setup-backups`.
- [x] Pasang ekstensi VS Code `Dart-Code.flutter` dan `Dart-Code.dart-code` (versi 3.144.0).
- [x] Pemilik mengaktifkan Developer Mode; nilai Windows terverifikasi aktif dan symlink plugin berhasil dibuat.
- [x] Pulihkan dependency menggunakan `flutter pub get` pada cache profil Windows baru; tidak melakukan upgrade paket atau perubahan lockfile.
- [x] Verifikasi akselerasi emulator WHPX usable.
- [x] Pertahankan emulator `Small_Phone`; emulator lama sempat memerlukan otorisasi ADB dari profil sebelumnya.
- [x] Buat emulator `Cermatify_Dev_API37` dari system image yang sudah tersedia, tanpa mengunduh ulang system image; boot selesai (`sys.boot_completed=1`) dan ADB mengenali perangkat.
- [x] `flutter analyze --no-pub`: No issues found.
- [x] `flutter test --no-pub --reporter compact`: 158 tes lulus, termasuk tes landing responsif yang sebelumnya belum dapat dijalankan.
- [x] `flutter build web --release --no-pub --base-href /cermatify/`: berhasil; Wasm dry run berhasil. Hanya build lokal, tidak deploy.
- [x] `flutter build apk --debug --no-pub`: berhasil (build pertama 590,3 detik); APK baru `build/app/outputs/flutter-apk/app-debug.apk`, 172.188.241 byte.
- [x] Jalankan `flutter doctor -v` dengan PATH pengguna yang sudah dipulihkan: Flutter, Windows, Chrome, Visual Studio Build Tools, perangkat, dan jaringan terdeteksi.
- [ ] Lisensi opsional `microxr-sysimage-license` belum diterima. Lisensi SDK Android yang diperlukan untuk paket proyek sudah ada; tidak memasang microXR. `flutter doctor` tetap memberi satu kategori peringatan lisensi opsional ini. Belum menyatakan seluruh doctor hijau.
- [x] APK debug baru berhasil dipasang dan diluncurkan di `Cermatify_Dev_API37`; proses aplikasi aktif, tampilan awal landing terkonfirmasi melalui screenshot `build/cermatify-setup-android.png`, dan pemeriksaan log `AndroidRuntime:E`/`flutter:E` tidak menunjukkan error pada smoke test ini. Tidak login atau menjalankan transaksi.

### Lokasi dan penggunaan

| Kebutuhan | Lokasi |
| --- | --- |
| Flutter / Dart | `E:/develop/flutter/bin` |
| Android SDK | `E:/android` |
| Java / JAVA_HOME | `E:/develop/jdk-21/jdk-21.0.12.1+1` |
| Android command-line tools | `E:/android/cmdline-tools/22.0/bin` |
| ADB | `E:/android/platform-tools/adb.exe` |
| Emulator / AVD | `E:/android/emulator`, `E:/android/avd` |
| Backup variabel pengguna sebelum setup | `E:/develop/setup-backups/flutter-user-env-20261024-170938.json` |

Tutup dan buka ulang VS Code/terminal agar PATH pengguna yang baru terbaca. Proses aplikasi yang sudah berjalan dapat tetap membawa PATH lama. Tidak perlu memasang Dart SDK terpisah atau memperbarui Flutter ke versi lain untuk proyek ini.

```powershell
flutter --version
flutter doctor -v
flutter run -d chrome
flutter emulators
flutter emulators --launch Cermatify_Dev_API37
flutter devices
flutter run -d emulator-5554
```

Nomor emulator dapat berubah; gunakan ID dari `flutter devices`. Emulator uji saat setup dijalankan tanpa jendela, lalu dihentikan setelah smoke test; daemon Gradle uji juga dihentikan agar tidak menahan memori. Untuk penggunaan interaktif, luncurkan emulator melalui VS Code/Android Studio atau perintah di atas.

Pemeriksaan ini memulihkan toolchain, bukan membuktikan login, upload, pembayaran atau withdraw produksi berfungsi. Verifikasi visual manual, akun nyata dan kebijakan bisnis pada audit sebelumnya tetap terbuka.

Rujukan setup: [Flutter Android setup](https://docs.flutter.dev/platform-integration/android/setup), [variabel lingkungan Android](https://developer.android.com/tools/variables), [kompatibilitas Java–Gradle](https://docs.gradle.org/current/userguide/compatibility.html), [instalasi arsip dan checksum Temurin](https://adoptium.net/installation/archives).

## Kajian proposal dan draft landing page — 24 Oktober 2026

Permintaan aktif: pelajari proposal, sarankan landing page, dan klarifikasi bagian yang belum jelas. Ini mengizinkan penyusunan draft Tahap 1; tidak mengubah kode aplikasi atau memulai seluruh tahap lanjutan.

- [x] Ekstrak proposal 57 halaman secara lokal serta tinjau diagram/tabel/tampilan yang relevan; bedakan rencana, hasil survei dan kemampuan source.
- [x] Rangkum informasi produk, target pengguna/mentor, tiga layanan, alur, harga referensi, model pendapatan, strategi, risiko dan identitas visual dengan nomor halaman.
- [x] Cocokkan nama layanan dengan Paperlink/Complink/Kuesioner/Sourcelink. Temukan bukti bahwa aksi membuat dari daftar Kuesioner menuju Sourcelink (`kuesioner_view.dart:224`); audit konsolidasi menyeluruh tetap backlog.
- [x] Susun struktur halaman, draft headline/deskripsi/CTA, empat manfaat dengan bukti source, alur per jenis layanan, serta daftar klaim yang perlu dibatasi.
- [x] Minta tiga klarifikasi yang belum terjawab; jawaban sudah diterima: nama publik mengikuti proposal, kompetensi/interview dengan semester 5 sebagai acuan, ulasan asli ada dan data/izin akan dilengkapi.
- [x] Pertahankan keputusan terbaru saat berbeda dari proposal: harga belum final, mentoring 25%/75%, pendapatan kuesioner 100% untuk Cermatify. Angka/proyeksi proposal bukan harga atau pendapatan aktif yang otomatis disetujui.
- [x] Simpan kajian lengkap di [docs/landing-page-proposal-review.md](docs/landing-page-proposal-review.md). Teks sepuluh jawaban awal pemilik dipertahankan persis.
- [x] Pemilik menyetujui copy/struktur dan bagian implementasi pertama: hero serta tiga kartu layanan.
- [ ] Materi ulasan/rating dan izin diterima serta diperiksa — Belum terverifikasi, walaupun pemilik sudah mengonfirmasi ketersediaannya.
- [ ] Selesaikan seluruh pengembangan landing/paket/jadwal/gateway/reward/backend — Bagian awal landing dikerjakan di Tahap 7; bagian lain tetap backlog dan bukan hasil kajian otomatis.

Validasi: hanya dokumentasi yang berubah. Tidak perlu menjalankan ulang Flutter karena tidak ada perubahan kode; hasil 158 tes/build pada setup sebelumnya tetap catatan sesi tersebut. PDF dan hasil ekstraksi/render tetap lokal, tidak dipublikasikan. Pemeriksaan akhir memakai `git diff --check` dan pemeriksaan status file.

## Tahap 7 — pembuka dan tiga kartu layanan, 24 Oktober 2026

Persetujuan pemilik: keseluruhan draft copy, urutan bagian, dan bagian implementasi pertama disetujui melalui chat. Bagian pertama mengikuti rekomendasi yang diajukan: pembuka dan tiga kartu layanan. Rencana peninjauan ulasan juga disetujui, tetapi materi 12 ulasan/rating, identitas sesuai izin, dan izin publikasi belum diterima untuk diperiksa.

### Perubahan dan status

- [x] Catat persetujuan copy/urutan/bagian awal pada dokumen kajian dan checklist Tahap 1.
- [x] Terapkan headline, deskripsi dan eyebrow yang sama pada hero desktop/mobile sesuai copy utama yang disetujui.
- [x] Ubah CTA hero menjadi Lihat Layanan yang menggulir ke judul/kartu layanan, dengan ruang di bawah header tetap; Masuk tetap menuju login.
- [x] Hormati preferensi pengurangan animasi pada CTA gulir.
- [x] Terapkan tiga nama publik dan manfaat/deskripsi yang disetujui: Cermat Paper, Cermat Competition, Cermat Kuesioner.
- [x] Gunakan tema, font, ilustrasi dan pola responsif yang sudah tersedia; teks kartu memakai warna yang terbaca dan tinggi mengikuti isi.
- [x] Hapus kutipan contoh dan tampilan Cerita Pengguna sementara menunggu materi asli; ganti klaim umum Pendamping terverifikasi pada hero dengan Pendampingan akademik.
- [x] Perbaiki kartu ringkasan hero yang sebelumnya memiliki tinggi tetap agar teks 200% tidak overflow.
- [ ] Terima dan periksa materi 12 ulasan/rating serta izin publikasi sebelum mengaktifkan bagian animasi — Belum terverifikasi; persetujuan rencana tidak menandai penerimaan materi selesai.
- [ ] Lanjutkan Cara Kerja per layanan, informasi mentor dan CTA akhir sesuai urutan yang disetujui — Navigasi bagian dan FAQ dasar sudah diselesaikan pada kelanjutan di bawah; bagian lainnya tetap backlog.
- [ ] Paket/harga final, jadwal, video call, gateway/reward dan konsolidasi teknis kuesioner tetap backlog tahap terkait; tidak diubah melalui pekerjaan pembuka/kartu.

### File

- `lib/app/modules/landing/views/landing_view.dart`: hero, CTA gulir, tiga kartu, ringkasan responsif dan penghapusan ulasan contoh.
- `test/landing_responsive_test.dart`: sesuaikan pemeriksaan hero dan tambahkan skenario interaksi gulir, header tetap, teks diperbesar serta pengurangan animasi.
- `docs/landing-page-proposal-review.md`: persetujuan dan status implementasi awal.
- `TODO_WEB.md`: progres, validasi dan materi yang masih menunggu.

### Validasi

- [x] `flutter analyze --no-pub`: No issues found.
- [x] `flutter test --no-pub --reporter expanded`: 162 tes lulus; log lokal `build/landing-full-test.log`.
- [x] Dua belas tes landing mencakup hero desktop/mobile, lebar 320/375/600/768/1024/1366/1440/1920, gulir tanpa berpindah route, judul layanan tidak tertutup header, serta teks 200% dengan pengurangan animasi.
- [x] `flutter build web --release --no-pub --base-href /cermatify/`: berhasil; Wasm dry run berhasil. Tidak deploy.
- [x] Smoke test Chrome lokal pada 1440×1200 dan viewport mobile 390×844; screenshot hero dan kartu ditinjau. CDP melaporkan 0 exception runtime selama pengambilan screenshot. Renderer software dipakai karena screenshot headless melalui GPU Windows sempat timeout.
- [x] Perbaikan tinggi kartu desktop berdasarkan temuan browser sudah diuji ulang melalui analyzer, seluruh tes, build dan screenshot baru.
- [x] Kembalikan perubahan otomatis dua file generated Windows agar diff aplikasi tetap terbatas pada landing dan tes terkait.
- [x] `git diff --check`: lulus. Tidak ada dependency aplikasi, aturan Firestore, transaksi, route internal atau konfigurasi produksi yang diubah.

Screenshot lokal untuk ditinjau: [desktop](build/landing-approved-desktop.png), [mobile](build/landing-approved-mobile.png), [kartu pada mobile](build/landing-approved-mobile-services.png). Server/profil browser uji terpisah dari browser pengguna; proses uji ditutup setelah selesai.

Batas validasi: viewport mobile Chrome bukan perangkat Android fisik; belum menguji ulang login, pembayaran, upload, penarikan atau akun nyata. Pemeriksaan zoom browser, screen reader dan penerimaan keseluruhan landing tetap bagian tahap berikutnya. Langkah berikut yang direkomendasikan adalah Cara Kerja dengan alur mentoring dan kuesioner yang dibedakan.

## Tahap 7 — URL root dan pratinjau ulasan, 24 Oktober 2026

Lingkup permintaan: hapus kata landing dari URL halaman awal, gunakan tabel ulasan yang diberikan, dan beri saran penempatan detail paket.

- [x] Ubah `Routes.LANDING` menjadi `/`; pertahankan `/landing` sebagai alias publik yang mengalihkan ke root tanpa mengubah guard halaman privat.
- [x] Pertahankan strategi hash untuk halaman lain agar hosting GitHub Pages tetap memakai pola yang tersedia; tidak menambahkan kebutuhan rewrite server.
- [x] Terima 12 kutipan/rating/nama **contoh fiktif** dari pemilik. Jangan mencatat tabel ini sebagai ulasan pelanggan asli atau izin identitas nyata.
- [x] Terapkan pratinjau debug/development dengan dua baris × enam entri unik, arah berlawanan, label fiktif pada bagian dan kartu, tombol jeda/lanjut, serta jeda saat hover/fokus/di luar viewport.
- [x] Pengurangan animasi/accessibility navigation menampilkan daftar statis yang dapat digeser; salinan putaran visual tidak dibacakan ulang sebagai pengguna lain.
- [x] Sembunyikan pratinjau dari release; pemeriksaan bundle memastikan nama/kutipan contoh tidak ikut sebagai konten ulasan release.
- [ ] Terima dan verifikasi data ulasan nyata beserta izin jika akan dipublikasikan sebagai pengalaman pengguna — Masih terbuka. Bagian Tahap 5 tentang bukti kepercayaan belum selesai hanya karena animasi contoh tersedia.
- [x] Baca usulan paket tambahan pemilik: Konsultasi Awal (1 × 60 menit, Rp75.000 usulan) dan Pendampingan Terarah (4 × 60 menit, Rp250.000 usulan), berikut kuota dan masa berlaku.
- [x] Catat rekomendasi: ringkasan paket di landing setelah Cara Kerja; ketentuan lengkap sebelum pemesanan. Harga/cakupan belum dinyatakan sebagai produk aktif dan bagian paket belum diimplementasikan pada pekerjaan ini.
- [ ] Selaraskan usulan komisi 15% pada catatan tambahan dengan keputusan sebelumnya 25%/75% sebelum backend/ketentuan pendapatan diperbarui — Tidak mengubah transaksi melalui pekerjaan URL/ulasan.

### Validasi perubahan ini

- [x] `flutter analyze --no-pub`: No issues found.
- [x] `flutter test --no-pub --reporter expanded`: 166 tes lulus; log `build/root-reviews-test.log`.
- [x] Tes meliputi pembukaan root dan redirect legacy, keunikan route serta guard privat, CTA landing, pergerakan dua baris berlawanan, jeda persisten, serta swipe pada teks 200%/pengurangan animasi.
- [x] Build web release dan debug berhasil; Wasm dry run berhasil. Debug disimpan lokal di `build/reviews-debug-web`, release di `build/web`; tidak deploy.
- [x] Chrome lokal memverifikasi root dan redirect URL lama pada kedua build. Dengan base href `/cermatify/`, URL akhirnya `http://127.0.0.1:8844/cermatify/`, tanpa fragmen landing. Port server pengguna tidak dipasang tetap pada kode.
- [x] Browser development desktop/mobile ditinjau dari screenshot; CDP melaporkan 0 exception runtime. Nama Aditya Pratama/Kirana Larasati dan copy pratinjau tidak ditemukan di bundle release.

File: `lib/app/routes/app_routes.dart`, `app_pages.dart`, `route_access_middleware.dart`; widget baru `lib/app/modules/landing/widgets/review_preview_section.dart`; pemanggilan pada landing; tes route, landing dan preview; dokumen kajian dan todo. Perubahan generated Windows yang sudah ada sebelum tugas ini dipertahankan.

Cara melihat: lakukan **hot restart** (`R` di terminal Flutter) atau mulai ulang `flutter run`, kemudian buka root server, misalnya `http://localhost:50822/`. Ulasan contoh terlihat pada `flutter run` mode debug; build release tidak menampilkannya. Bila port berbeda, gunakan port yang ditampilkan Flutter.

Pratinjau lokal: [desktop](build/reviews-development-desktop.png), [mobile](build/reviews-development-mobile.png). Rekomendasi paket dan status fiktif juga dicatat di [kajian landing bagian 10](docs/landing-page-proposal-review.md).

## Sinkronisasi enam jawaban pemilik — 24 Oktober 2026

Permintaan: periksa bagian jawaban pemilik dan gunakan jawaban yang sudah tersedia. Bagian tersebut sebelumnya belum tercermin lengkap pada daftar status; status tersebut kini diperbaiki.

- [x] Baca seluruh enam rincian, termasuk reward/idempotensi serta kapasitas admin/SLA/retensi.
- [x] Ubah status rincian paket/CTA, mentor, jadwal/pembatalan, transaksi, reward dan dukungan/data menjadi **draft jawaban tersedia**; jangan lagi meminta informasi dasar tersebut dari awal.
- [x] Jadikan usulan 15%, daring eksternal, jam dukungan 09.00–17.00 WIB dan retensi berbasis jenis data sebagai acuan draft terbaru, dengan riwayat jawaban awal tetap tersedia.
- [x] Catat CTA terbaru Cari Mentor / Lihat Cara Kerja / Daftar sebagai Mentor untuk iterasi berikutnya; penerapan hero sebelumnya tetap tercatat terpisah.
- [x] Pertahankan seluruh teks enam jawaban lanjutan dan sepuluh jawaban awal persis; validasi perbandingan dilakukan sebelum penulisan.
- [x] Perbarui `docs/landing-page-proposal-review.md` agar tidak lagi menyebut rincian yang telah diberikan sebagai belum tersedia.
- [ ] Implementasikan rincian yang telah dikonfirmasi pemilik sesuai syarat operasional sumber — Persetujuan terbaru diterima setelah sinkronisasi ini; pelaksanaan tetap backlog dan tidak memerlukan pengulangan jawaban dasar.

Validasi perubahan dokumentasi: perbandingan teks sumber jawaban lulus; UTF-8, struktur enam jawaban dan pemeriksaan whitespace diperiksa. Tidak mengubah kode aplikasi atau menjalankan ulang tes Flutter untuk pekerjaan dokumentasi ini. Hasil 166 tes pada tahap sebelumnya tetap catatan tahap tersebut, bukan hasil tes baru.

## Tahap 7 — navigasi landing dan konfirmasi terbaru, 24 Oktober 2026

Arahan pemilik: seluruh arahan saat ini sudah dikonfirmasi; perubahan akan diberitahukan kemudian. Untuk awal kelanjutan ini, perbarui navigasi. Persetujuan tersebut diterima tanpa meminta ulang enam jawaban yang sudah diberikan. Implementasi pada langkah ini berfokus pada navigasi dan tujuan FAQ dasarnya.

- [x] Catat enam jawaban sebagai arah yang disetujui, termasuk paket Rp75.000/Rp250.000 dan komisi mentoring 15%; pertahankan teks jawaban asli dan riwayat 25%/75%.
- [x] Buat menu desktop: Layanan, Cara Kerja, Jadi Mentor, FAQ, Masuk dan Daftar.
- [x] Sediakan menu ringkas pada HP/tablet serta saat ukuran teks diperbesar; Masuk tetap terlihat dan menu menutup setelah pilihan dibuat atau Escape ditekan.
- [x] Gulir ke bagian Layanan, Cara Kerja dan FAQ dengan judul tidak tertutup header tetap; tandai bagian aktif pada desktop. Hormati preferensi pengurangan animasi.
- [x] Jadikan logo tombol kembali ke awal halaman.
- [x] Arahkan Jadi Mentor ke formulir register yang sudah ada dengan argumen peran `mentor`; Daftar pengguna tidak membawa argumen mentor. Masuk menuju login.
- [x] Tambahkan enam FAQ dasar publik mengenai layanan, akun, pemilihan mentor, pembayaran manual, pendaftaran mentor dan batas pendampingan akademik.
- [x] Perbaiki pembungkusan teks badge ringkasan agar tampilan lebar 320 piksel dengan teks 200% tidak overflow.
- [x] Jalankan `flutter analyze --no-pub`: tidak ada masalah.
- [x] Jalankan seluruh `flutter test --no-pub --reporter expanded`: **176 tes lulus**, termasuk 10 tes navigasi baru. Log lokal: `build/landing-navigation-full-test.log`.
- [x] Bangun web rilis dengan `--base-href /cermatify/`: berhasil; Wasm dry run berhasil.
- [x] Periksa Chrome lokal pada desktop 1440×1200 dan HP 390×1000: header/menu terlihat baik; URL root dan pengalihan `/landing` tetap bekerja; **0 exception runtime** pada smoke test. Tangkapan layar lokal: `build/landing-navigation-desktop.png` dan `build/landing-navigation-mobile-menu.png`.
- [ ] Lanjutkan informasi mentor/paket serta CTA sesuai acuan yang disetujui. Arahan 25 Oktober 2026 memindahkan petunjuk penggunaan rinci ke tutorial setelah login; landing cukup menampilkan gambaran singkat Cara Kerja. Belum mengaktifkan booking, paket atau gateway melalui perubahan navigasi ini.

File implementasi: `lib/app/modules/landing/views/landing_view.dart`, `lib/app/modules/landing/widgets/landing_navigation.dart`, `lib/app/modules/landing/widgets/landing_faq.dart`, dan `test/landing_navigation_test.dart`. Kajian diselaraskan pada bagian 12 `docs/landing-page-proposal-review.md`. Belum melakukan deployment.

## Arahan tutorial setelah login — 25 Oktober 2026

Pemilik menetapkan bahwa urutan penggunaan layanan dijelaskan melalui pop-up tutorial setelah pengguna login. Tutorial juga harus bisa dipicu kembali melalui tombol ikon tanda tanya dalam lingkaran. Arahan ini menggantikan rencana menempatkan petunjuk penggunaan rinci sebagai pekerjaan landing berikutnya. Navigasi dan bagian Cara Kerja yang sudah tersedia tetap ada; pengunjung cukup mendapat gambaran singkat sebelum masuk.

- [x] Catat dua pemicu yang diminta: setelah login dan tombol bantuan untuk membuka kembali tutorial.
- [x] Selaraskan rencana landing serta kajian proposal dengan penempatan tutorial di dalam aplikasi.
- [ ] Bangun tutorial pop-up per layanan berdasarkan alur aktual Cermat Paper, Cermat Competition dan Cermat Kuesioner.
- [ ] Hubungkan tutorial dengan keberhasilan login serta tombol bantuan berbentuk tanda tanya dalam lingkaran yang mudah ditemukan.
- [ ] Siapkan tombol Sebelumnya, Berikutnya, Lewati/Tutup dan Selesai, beserta navigasi keyboard dan label aksesibilitas.
- [ ] Tentukan serta terapkan frekuensi tampil otomatis dan penyimpanan status tutorial. Rekomendasi UX: tampil otomatis pada login pertama, lalu buka ulang kapan saja melalui tombol bantuan; frekuensi ini adalah rekomendasi, bukan rincian yang sudah disebut pemilik.
- [ ] Uji pemicu login, pembukaan ulang, penutupan tutorial, perpindahan langkah dan tampilan HP/desktop sebelum menandai fitur selesai.

Status: **arahan tercatat; fitur tutorial belum diimplementasikan**. Perubahan pada langkah ini hanya dokumentasi; tidak menjalankan ulang tes Flutter. Urutan landing berikutnya berfokus pada informasi mentor/paket dan CTA dengan gambaran Cara Kerja yang singkat.

## Tahap 7 — CTA penutup dan footer, 25 Oktober 2026

Permintaan: terapkan CTA terbaru di landing dan pertimbangkan footer. Footer ringkas ditambahkan sebagai penutup serta tempat navigasi dan bantuan. Pemilik mengoreksi alamat bantuan menjadi **cermatifycompany@gmail.com**; alamat tersebut menjadi acuan terbaru.

- [x] Ganti CTA penutup lama dengan judul **Siap menentukan langkah berikutnya?**, deskripsi pilihan penggunaan, tombol **Mulai sebagai Pengguna**, **Daftar sebagai Mentor**, dan tautan **Masuk di sini**.
- [x] Gunakan alur register/login yang sudah ada: pendaftaran mentor membawa argumen `mentor`; pengguna biasa tidak membawa argumen tersebut.
- [x] Buat CTA dengan kontras biru/putih; tombol tersusun vertikal pada HP atau ukuran teks besar dan tinggi mengikuti isi.
- [x] Tambahkan footer responsif: brand/deskripsi, navigasi Lihat layanan/Cara kerja layanan/Pertanyaan umum, email bantuan, jam Senin–Sabtu 09.00–17.00 WIB, target respons awal satu hari kerja, copyright dan Kembali ke atas.
- [x] Gunakan tautan `mailto:cermatifycompany@gmail.com` untuk membuka penulisan email; tidak mengirim email secara otomatis.
- [x] Pastikan tautan bagian footer menggulir ke judul yang tidak tertutup header tetap; Kembali ke atas menuju awal halaman.
- [x] Pertahankan jawaban asli pemilik dan arahan tutorial setelah login; sinkronkan kajian pada bagian 14 `docs/landing-page-proposal-review.md`.
- [x] `flutter analyze --no-pub`: tidak ada masalah.
- [x] Seluruh `flutter test --no-pub --reporter expanded`: **186 tes lulus**, termasuk 10 tes tambahan untuk CTA/footer. Log lokal: `build/landing-cta-footer-full-test.log`.
- [x] Pengujian tambahan memeriksa tiga jalur CTA pada HP/desktop, navigasi footer, tujuan email memakai launcher tiruan, serta CTA/footer pada lebar 320 piksel dan teks 200%.
- [x] `flutter build web --release --no-pub --base-href /cermatify/`: berhasil; Wasm dry run berhasil.
- [x] Smoke test Chrome lokal pada desktop 1440×1200 dan HP 390×1000: tampilan CTA/footer ditinjau, root dan pengalihan legacy tetap berfungsi, **0 exception runtime** pada pemeriksaan ini. Screenshot lokal: [desktop](build/landing-cta-footer-desktop.png), [CTA HP](build/landing-cta-mobile.png), [footer HP](build/landing-footer-mobile.png).
- [x] `git diff --check` dan perbandingan teks enam jawaban lanjutan serta sepuluh jawaban awal: lulus.
- [ ] Tambahkan tautan syarat/privasi setelah dokumen publik tersedia dan ditinjau.
- [ ] Lanjutkan bagian informasi mentor/paket sesuai arahan yang sudah disetujui; tutorial setelah login tetap backlog tersendiri.

File aplikasi: `lib/app/modules/landing/widgets/landing_cta.dart`, `landing_footer.dart`, serta integrasi pada `lib/app/modules/landing/views/landing_view.dart`. Tes ditambahkan pada `test/landing_navigation_test.dart`. Belum deployment atau menguji pengiriman/penerimaan email sungguhan; tes email memeriksa pembukaan tujuan `mailto`, bukan status kotak masuk.

## Penanda edit style Cara Kerja — 25 Oktober 2026

- [x] Tambahkan komentar yang bisa dicari dengan `EDIT CARA KERJA` pada `lib/app/modules/landing/views/landing_view.dart`: judul/subjudul, isi empat langkah, kolom/breakpoint, jarak, lingkaran/angka, judul langkah, deskripsi dan garis bawah.
- [x] Tandai bahwa `_SectionHeader` juga dipakai bagian Layanan dan FAQ sehingga perubahan stylenya memengaruhi bagian tersebut.
- [x] Pertahankan isi empat langkah dan pengaturan style terbaru pengguna; langkah ini hanya menambahkan komentar panduan.

Validasi: pemeriksaan lokasi penanda dan `git diff --check`. Tidak menjalankan ulang tes Flutter karena perubahan langkah ini hanya komentar dan dokumentasi.

## Posisi nomor Cara Kerja di atas teks — 25 Oktober 2026

- [x] Ubah susunan `_StepTile` dari `Row` menjadi `Column` dengan rata kiri; lingkaran nomor berada di atas judul dan deskripsi.
- [x] Ganti jarak horizontal dengan `SizedBox(height: 12)`; hapus pembungkus `Expanded` agar tinggi langkah mengikuti isi; garis bawah tetap selebar kolom.
- [x] Perbarui komentar `EDIT CARA KERJA` untuk menunjukkan pengaturan posisi serta jarak vertikal nomor.
- [x] Jalankan 32 tes landing responsif dan navigasi: seluruhnya lulus. Log lokal: `build/landing-steps-layout-test.log`.
- [x] `git diff --check`: lulus.

File: `lib/app/modules/landing/views/landing_view.dart`, komponen `_StepTile`. Isi empat langkah dan jumlah kolom mengikuti perubahan pengguna yang sudah tersedia.

Catatan validasi tambahan: `flutter analyze --no-pub` dan analisis langsung file tidak mengembalikan hasil selama pemeriksaan, sehingga dihentikan. Tidak mengklaim analisis statis lulus pada langkah ini; kompilasi serta 32 tes landing/navigasi di atas berhasil.

## Alignment tengah layanan/Cara Kerja dan akses Firebase — 25 Oktober 2026

- [x] Ratakan judul/subjudul bagian Layanan dan Cara Kerja ke tengah dengan parameter `textAlign` pada `_SectionHeader`.
- [x] Posisikan ikon dan seluruh teks pada tiga kartu layanan di tengah.
- [x] Posisikan lingkaran nomor di tengah atas judul; ratakan judul/deskripsi ke tengah pada keempat langkah Cara Kerja.
- [x] Pertahankan isi dan jumlah langkah terbaru pengguna serta layout responsif yang tersedia; beri komentar penanda alignment untuk pengeditan berikutnya.
- [x] Jalankan 32 tes landing responsif dan navigasi: seluruhnya lulus. Log lokal: `build/landing-center-layout-test.log`.
- [x] Catat laporan pemilik bahwa akses Firebase sudah tersedia kembali; perbarui status penundaan di bagian P1 Firebase Web. Konfigurasi lokal menunjuk proyek `cermatify`.
- [ ] Verifikasi akses proyek melalui Console/sesi pengembangan, Authorized Domains, login/registrasi tiap role, persistence/logout, dan kesiapan App Check sesuai checklist P1. Status pengujian tersebut tetap belum selesai; perubahan alignment ini tidak menerapkan konfigurasi atau deployment Firebase.

File UI: `lib/app/modules/landing/views/landing_view.dart`, komponen `_SectionHeader`, `_FeatureTile` dan `_StepTile`. Validasi langkah ini menggunakan kompilasi/widget test dan pemeriksaan diff; tidak mengklaim hasil analisis statis atau build web baru.

## Logo footer berbingkai biru — 25 Oktober 2026

- [x] Tambahkan logo Cermatify di sebelah kiri nama brand pada footer, menggunakan aset `assets/images/logo.jpeg`.
- [x] Gunakan kotak 48×48, border biru 1,5 piksel, radius sudut 12 dan jarak 12 ke nama brand; teks dapat membungkus pada layar sempit/ukuran teks besar.
- [x] Tandai pengaturan dengan komentar `EDIT LOGO FOOTER` pada `lib/app/modules/landing/widgets/landing_footer.dart`.
- [x] Empat tes footer yang sudah tersedia lulus: navigasi desktop/HP, tautan email, serta lebar 320 piksel dengan teks 200%. Format Dart dan `git diff --check` bersih.

## Domain dan usulan fokus berikutnya — 25 Oktober 2026

Pemilik menyatakan akses Firebase sudah tersedia dan memiliki domain **cermatify.com**, tetapi belum melakukan hosting. Ini pencatatan informasi pemilik; belum memverifikasi kepemilikan/DNS, menghubungkan domain atau menerapkan deployment.

- [x] Catat domain produksi yang direncanakan sebagai `cermatify.com`; domain REST API lama `cermatify.my.id` tetap tidak digunakan.
- [x] Susun rekomendasi: lanjutkan validasi backend/integrasi alur inti sebelum memperluas UI. Landing sudah memiliki pembuka, layanan, Cara Kerja ringkas, FAQ, CTA dan footer.
- [ ] Prioritas pertama yang direkomendasikan: verifikasi proyek Firebase/konfigurasi lokal, domain development, registrasi/login customer/mentor/admin, verifikasi mentor, persistence/logout serta akses data sesuai role. Checklist emulator yang sudah lulus tidak otomatis membuktikan perilaku proyek Firebase aktual.
- [ ] Selesaikan P0 upload: pencabutan secret Cloudinary lama dan pembatasan preset sebelum memakai upload nyata.
- [ ] Validasi alur inti bertahap: profil/daftar mentor → pengajuan/order → upload bukti → verifikasi admin → chat; jalur kuesioner diuji tersendiri. Gunakan data uji yang terpisah untuk pemeriksaan.
- [ ] Bangun transaksi tepercaya/ledger, komisi 15%, withdraw/refund dan reward sesuai rancangan yang dikonfirmasi sebelum dinyatakan aktif; gateway mengikuti kesiapan alur pembayaran.
- [ ] Sesuaikan UI, keadaan loading/error dan tutorial setelah login berdasarkan alur yang telah berhasil diuji.
- [x] Siapkan dan deploy Firebase Hosting awal pada `https://cermatify.web.app` berdasarkan permintaan pemilik 25 Oktober 2026.
- [ ] Sambungkan domain `cermatify.com` dan selesaikan pemeriksaan Auth/App Check serta penerimaan fitur sebelum menyatakan seluruh layanan siap produksi.

Status: **rekomendasi urutan, belum memulai perubahan backend atau konfigurasi eksternal**. Hosting domain bukan prasyarat untuk melanjutkan pengujian lokal/emulator. Rujukan teknis: [Firebase Local Emulator Suite](https://firebase.google.com/docs/emulator-suite), [Hosting: test/preview/deploy](https://firebase.google.com/docs/hosting/test-preview-deploy) dan [Hosting: custom domain](https://firebase.google.com/docs/hosting/custom-domain). Perubahan pada langkah ini hanya dokumentasi; tidak menjalankan ulang tes aplikasi.

## Penyesuaian panduan Firebase Hosting — 25 Oktober 2026

Pemilik membagikan panduan Firebase Hosting/Spark dan domain kustom. Panduan ditinjau terhadap proyek lokal serta dokumentasi resmi; belum menjalankan inisialisasi, deployment atau perubahan DNS.

- [x] Identifikasi penyesuaian Flutter: artefak publik adalah hasil build `build/web`; untuk domain root gunakan base href `/`, menggantikan `/cermatify/` yang dipakai workflow GitHub Pages saat ini. Sertakan konfigurasi build upload/App Check yang berlaku ketika menyiapkan rilis.
- [x] Konfirmasi kondisi lokal: `firebase.json` sudah memuat konfigurasi Flutter dan Firestore Rules, tetapi belum memiliki bagian Hosting; `.firebaserc` belum tersedia. Konfigurasi yang sudah ada perlu dipertahankan saat penyiapan Hosting.
- [x] Catat bahwa Spark menyediakan kuota Hosting tanpa biaya dalam batas pemakaiannya; status billing proyek aktual belum diverifikasi melalui Console.
- [x] Siapkan konfigurasi Hosting untuk `build/web`, pilihan proyek `cermatify`, uji artefak lalu deploy khusus Hosting pada 25 Oktober 2026. Deployment tidak sekaligus menerapkan Firestore Rules yang tercantum di konfigurasi.
- [ ] Setelah artefak teruji, pertimbangkan preview Hosting untuk pengujian bersama; penyambungan `cermatify.com` memerlukan konfigurasi domain/DNS dan pemeriksaan HTTPS serta Firebase Auth/App Check.

Referensi: [Hosting quickstart](https://firebase.google.com/docs/hosting/quickstart), [kuota dan harga Hosting](https://firebase.google.com/docs/hosting/usage-quotas-pricing), [custom domain](https://firebase.google.com/docs/hosting/custom-domain). Perubahan pada langkah ini hanya dokumentasi; tidak menjalankan ulang tes Flutter.

## Inisialisasi dan deployment Firebase Hosting — 25 Oktober 2026

Permintaan pemilik: lakukan init dan deploy. Penyiapan dilakukan dengan menambahkan konfigurasi Hosting ke file yang sudah ada; tidak menjalankan wizard yang dapat menimpa konfigurasi Flutter/Firestore atau `index.html` hasil build.

**Hasil live:** [cermatify.web.app](https://cermatify.web.app) dan [cermatify.firebaseapp.com](https://cermatify.firebaseapp.com). Situs `cermatify`, versi Hosting `a6a8304593f4a2c9`, rilis 25 Oktober 2026 sekitar 15.42 WIB. Domain `cermatify.com` belum disambungkan.

- [x] Tambahkan `hosting.public = build/web`, fallback ke `index.html`, serta header `Cache-Control: no-cache` di `firebase.json`; pertahankan konfigurasi Flutter/Firestore yang sudah ada.
- [x] Tambahkan `.firebaserc` dengan proyek default `cermatify`; abaikan cache deployment lokal `.firebase/` melalui `.gitignore`.
- [x] Siapkan Firebase CLI 15.28.1 melalui `npx`; pemilik menyelesaikan autentikasi Google langsung di browser. CLI terautentikasi sebagai `cermatifycompany@gmail.com` dan akses situs proyek dikonfirmasi lewat API Hosting.
- [x] Build rilis Flutter Web terbaru dengan base href `/`, cloud `rgovyuw1` dan preset `flutter_upload`; build serta Wasm dry run berhasil.
- [x] Seluruh 186 tes Flutter lulus sebelum deployment. Log lokal: `build/firebase-hosting-full-test.log`.
- [x] Validasi JSON/target/base href dan pemindaian pola credential privat pada artefak: lulus. Tidak menyimpan token CLI di repository.
- [x] Periksa build root lokal di Chrome: landing, legacy `/landing`, serta guard tamu `/profile` dan `/admin-dashboard` lulus; 0 exception runtime pada smoke test.
- [x] Jalankan deploy khusus Hosting melalui `npx --yes firebase-tools@15.28.1 deploy --only hosting --project cermatify --non-interactive`; CLI melaporkan Deploy complete. Log lokal: `build/firebase-hosting-deploy.log`.
- [x] Verifikasi HTTPS/HTTP 200 serta SHA-256 file publik terhadap build lokal untuk `index.html`, `flutter_bootstrap.js`, `main.dart.js`, `manifest.json` dan logo. Alamat alternatif `cermatify.firebaseapp.com` juga menyajikan index yang sama.
- [x] Periksa situs live di Chrome: root, pengalihan legacy dan dua guard tamu lulus; 0 exception runtime pada smoke test. Screenshot lokal: `build/firebase-hosting-live.png`.
- [x] Perbarui petunjuk deploy ulang dan rollback di `docs/WEB_DEPLOYMENT.md`; `git diff --check` lulus.
- [ ] Sambungkan DNS/domain `cermatify.com` ke Hosting, lalu periksa HTTPS dan konfigurasi Auth/App Check domain tersebut.
- [ ] Lengkapi penerimaan login/registrasi tiap role, upload nyata, transaksi dan persyaratan backend lainnya; deployment Hosting ini tidak membuktikan seluruh alur bisnis sudah aktif.
- [ ] Isi site key reCAPTCHA dan selesaikan App Check sesuai checklist P1. Build ini mengikuti pengecualian sementara tanpa App Check yang sudah tercatat; tidak mengubah enforcement atau deploy Firestore Rules.

Batas validasi: belum menjalankan analisis statis baru pada tahap deployment ini karena percobaan sebelumnya tidak mengembalikan hasil. Build release dan seluruh tes lulus. Workflow GitHub Pages yang sudah tersedia tidak diubah, dan tidak mengubah DNS atau menambah tagihan/billing proyek.

## Verifikasi DNS domain kustom — 25 Oktober 2026

- [x] Periksa DNS setelah pemilik memasang record melalui Hostinger: A `cermatify.com` mengarah ke `199.36.158.100` dan TXT berisi `hosting-site=cermatify`.
- [x] Konfirmasi TXT terlihat melalui resolver lokal serta nameserver `aurora.dns-parking.com` dan `nebula.dns-parking.com`.
- [ ] Selesaikan verifikasi Firebase dan provisioning HTTPS. Saat pemeriksaan ini, HTTPS `cermatify.com` belum lolos validasi sertifikat; belum menyatakan domain Connected atau HTTPS siap.

Tidak mengubah record DNS pada langkah pemeriksaan ini. Pemilik dapat mencoba Verify kembali; propagasi DNS dan provisioning sertifikat dapat memerlukan hingga 24 jam menurut [dokumentasi Firebase](https://firebase.google.com/docs/hosting/custom-domain).

## Panduan pembaruan Hosting dari VS Code — 25 Oktober 2026

- [x] Catat laporan pemilik bahwa domain sudah berstatus **Minting certificate**; provisioning HTTPS masih berlangsung, belum menyatakan Connected berdasarkan laporan ini.
- [x] Dokumentasikan alur simpan/uji lokal → build Flutter rilis dengan base href `/` → deploy khusus Hosting → periksa situs di `docs/WEB_DEPLOYMENT.md`.
- [x] Jelaskan bahwa hot reload dan commit/push Git tidak otomatis memperbarui Firebase Hosting pada konfigurasi saat ini; workflow GitHub yang tersedia masih menargetkan Pages.
- [x] Catat bahwa inisialisasi/domain DNS tidak perlu diulang untuk perubahan UI biasa, sedangkan login CLI diulang bila sesi memerlukannya dan konfigurasi build publik harus dipertahankan.
- [ ] Pertimbangkan otomatisasi Firebase Hosting melalui GitHub Actions sebagai pekerjaan terpisah jika dibutuhkan.

Langkah ini hanya memperbarui petunjuk/status; tidak melakukan deployment baru atau mengubah DNS. Uji aplikasi tidak dijalankan ulang untuk perubahan dokumentasi.

## Package Android dan audit Google Play — 28 Oktober 2026

Permintaan pemilik: ubah package Android menjadi `com.cermatify.app` dan periksa kesiapan unggah Google Play. Pemilik mengonfirmasi belum pernah mengunggah Cermatify, dan akun Play Console yang digunakan adalah personal/pribadi. Tanggal pembuatan akun belum diketahui.

- [x] Ganti `applicationId` dan namespace Android menjadi `com.cermatify.app`; pindahkan serta sesuaikan package `MainActivity`.
- [x] Daftarkan Android app baru pada proyek Firebase `cermatify`: `1:1083109793751:android:f1aa56860023933c093592`; aplikasi Firebase lama tetap ada dan data pengguna proyek tidak dihapus.
- [x] Unduh `google-services.json` resmi yang memuat package baru, selaraskan Android `FirebaseOptions` dan metadata `firebase.json`, lalu aktifkan plugin Google Services pada modul Android app.
- [x] Tambahkan izin `INTERNET` ke manifest utama agar ikut pada build rilis; sebelumnya izin hanya ada di debug/profile.
- [x] Verifikasi signing key rilis yang sudah ada: keystore/private key tersedia, bukan sertifikat debug, RSA 2048-bit/SHA384withRSA dan berlaku sampai 31 Maret 2053. Tidak membuat ulang signing key atau mencetak password.
- [x] `flutter analyze --no-pub`: tidak ada masalah, 16 detik. Log lokal `build/play-readiness-analyze.log`.
- [x] Seluruh tes Flutter: 186 lulus. Log lokal `build/play-readiness-flutter-test.log`.
- [x] Konfirmasi SDK Flutter 3.44.4 menyediakan compile/target API 36, min SDK 24; Android SDK 36 dan NDK 28.2.13676358 tersedia.
- [x] Build AAB/APK rilis bertanda tangan berhasil; dump manifest/badging mengonfirmasi `com.cermatify.app`, versi `1.0.0+1`, target/compile API 36, min 24 dan izin INTERNET pada artefak.
- [x] AAB lolos bundletool Google 1.18.3 dan verifikasi JAR; APK lolos apksigner (v2, fingerprint sesuai key rilis), zipalign 16 KB dan pemeriksaan ELF. Bundle memakai `PAGE_ALIGNMENT_16K`; seluruh native 64-bit lolos alignment.
- [x] Uji startup dan halaman login APK rilis pada emulator 16 KB/API 37/x86_64: aplikasi dan Firebase native terinisialisasi, tidak ditemukan fatal/unhandled exception aplikasi pada smoke test. Dialog System UI emulator sempat muncul dan hilang setelah Wait; batas ini dicatat pada laporan.
- [x] Susun laporan [GOOGLE_PLAY_READINESS.md](docs/GOOGLE_PLAY_READINESS.md), mencakup temuan teknis, penghalang rilis, sumber resmi dan checklist Play Console.
- [ ] Implementasikan jalur penghapusan akun/data di aplikasi serta resource permintaan penghapusan di web.
- [ ] Siapkan kebijakan privasi publik yang berlaku untuk aplikasi, tautkan di aplikasi dan Play Console, serta selesaikan syarat layanan.
- [ ] Telaah kepatuhan pembayaran QRIS/manual terhadap Google Play Billing per produk; pengecualian layanan online 1:1 memiliki syarat dan tidak otomatis mencakup seluruh layanan.
- [ ] Lengkapi Data safety, App access/akun peninjau, rating konten, target usia, iklan, identitas developer, aset/listing dan persyaratan pengujian akun personal.
- [ ] Jalankan penerimaan fitur Android dengan akun nyata: registrasi/login tiap role, verifikasi mentor, order, chat, upload, kuesioner dan kegagalan jaringan.
- [ ] Hapus fallback `dummyKuesioner` saat query gagal; gunakan keadaan error/kosong dan coba lagi agar data contoh tidak tampil sebagai data nyata.

Status audit: **belum siap rilis publik**. Build dan pemeriksaan teknis selesai; tidak mengunggah aplikasi ke Play Console pada langkah ini. Jika akun personal dibuat setelah 13 November 2023, syarat closed test minimum 12 tester selama 14 hari berlaku sesuai [panduan Google Play](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).

Artefak: AAB `build/app/outputs/bundle/release/app-release.aab` (67.696.770 byte), APK `build/app/outputs/flutter-apk/app-release.apk` (69.068.908 byte). SHA-256, hasil validasi, peringatan build/signing, screenshot dan daftar penghalang rilis tersedia di `docs/GOOGLE_PLAY_READINESS.md`. Build/validasi teknis selesai; belum melakukan unggahan Google Play atau deployment web pada pekerjaan Android ini.

## Kajian payment gateway dan otomasi keuangan — 28 Oktober 2026

Pemilik meminta integrasi payment gateway, verifikasi otomatis serta tools untuk memantau/mengelola uang masuk dan keluar. Setelah klarifikasi, pemilik memilih **bandingkan dahulu** dan menyatakan **belum punya akun merchant/sandbox**. Provider dan aktivasi belum ditentukan.

- [x] Audit alur saat ini: pembayaran manual/unggah bukti, approval admin, kredit saldo dan withdraw; cocokkan dengan keputusan komisi 15% serta empat jenis saldo.
- [x] Temukan ketidaksesuaian yang perlu ditangani saat implementasi: approval masih mengkredit harga penuh, minimum withdraw kode/rules masih Rp50.000 dan pengajuan belum mereservasi saldo.
- [x] Bandingkan Midtrans dan Xendit menggunakan sumber resmi terbaru, termasuk hosted checkout, webhook, payout, laporan dan komponen biaya. Harga final mengikuti penawaran merchant; jangan memakai artikel bantuan lama sebagai tarif final.
- [x] Susun rekomendasi awal **Midtrans Snap sandbox** untuk checkout awal; Xendit menjadi kandidat bila operasi payout/platform/pelaporan lebih luas diprioritaskan. Ini rekomendasi, belum keputusan pemilik.
- [x] Telaah tools pembukuan terpisah: dashboard gateway, ledger internal, lalu Mekari Jurnal/Accurate bila dibutuhkan. Tidak menganggap pembayaran diterima, settlement, layanan selesai dan payout mentor sebagai satu status.
- [x] Simpan kajian di [PAYMENT_GATEWAY_COMPARISON.md](docs/PAYMENT_GATEWAY_COMPARISON.md), termasuk kebutuhan backend terpercaya, secret, idempotensi, rekonsiliasi dan batas Google Play.
- [ ] Tentukan provider dan buat akun sandbox sebelum integrasi khusus provider; jangan kirim secret melalui chat.
- [ ] Implementasikan checkout/backend/webhook dan ledger yang diuji dengan transaksi sandbox, sesuai cakupan yang dipilih.
- [ ] Putuskan hosting backend: jika memakai Firebase Cloud Functions, deployment memerlukan Blaze. Belum memeriksa billing aktual atau melakukan perubahan paket/tagihan.
- [ ] Selesaikan pemetaan kewajiban Play Billing untuk Android sebelum mengaktifkan pembayaran eksternal pada distribusi Google Play.
- [ ] Siapkan produksi setelah uji sandbox, verifikasi merchant/bank dan rekonsiliasi lulus.

Status: kajian/perbandingan selesai; belum membuat akun provider, mengubah kode pembayaran, melakukan transaksi, deploy backend, memindahkan saldo atau mengganti alur produksi. Perubahan langkah ini hanya dokumentasi; tidak menjalankan ulang tes aplikasi. Jawaban asli pemilik tetap dipertahankan.

## Persiapan akun payment gateway — 28 Oktober 2026

- [x] Susun daftar persiapan sandbox dan aktivasi produksi pada `docs/PAYMENT_GATEWAY_COMPARISON.md`; Midtrans tetap rekomendasi, belum pilihan provider yang dikonfirmasi.
- [x] Bedakan persiapan awal (email/telepon, akun sandbox, akses key) dengan aktivasi produksi (verifikasi merchant, rekening/dokumen, kesiapan website dan kebijakan).
- [x] Konfirmasi `https://cermatify.com/` merespons HTTPS/HTTP 200 dan memuat aplikasi Flutter. Ini memperbarui catatan sebelumnya yang masih menunggu sertifikat; status Console/Auth/App Check tidak disimpulkan dari HTTP saja.
- [x] Pertahankan keputusan paket, komisi 15% dan minimum withdraw Rp20.000 yang sudah ada; tidak menanyakan ulang data bisnis tersebut.
- [ ] Pemilik memilih provider dan membuat akun sandbox; Server Key dimasukkan langsung ke konfigurasi backend, bukan chat.
- [ ] Siapkan backend dan endpoint webhook yang diuji; bila memakai Firebase Functions, putuskan aktivasi Blaze ketika siap deploy. Belum mengubah billing.
- [ ] Selesaikan dokumen/kesiapan layanan serta verifikasi merchant sebelum menerima pembayaran nyata.

Langkah ini hanya memeriksa URL bisnis dan memperbarui panduan/checklist; tidak membuat akun, membaca atau menyimpan secret gateway, mengaktifkan pembayaran, ataupun melakukan deployment baru.

## GoPay Merchant aktif — 28 Oktober 2026

- [x] Terima pembaruan pemilik bahwa akun GoPay Merchant sudah aktif; bedakan dari status akses akun gateway/sandbox yang sebelumnya belum tersedia.
- [x] Tinjau QRIS statis/dinamis GoPay Merchant dan jalur integrasi QRIS GoPay melalui Midtrans pada dokumentasi resmi; catat di `docs/PAYMENT_GATEWAY_COMPARISON.md`.
- [x] Utamakan pemeriksaan jalur integrasi akun yang sudah ada sebelum menyarankan pendaftaran merchant baru; belum menganggap akun GoPay Merchant otomatis mempunyai Server Key/API Midtrans.
- [ ] Konfirmasikan kepada bantuan/provider apakah merchant ID yang sudah ada dapat dipakai untuk API/webhook, produk yang perlu diaktifkan, sandbox dan tarif sesuai kategori Cermatify.
- [ ] Tentukan jalur provider setelah konfirmasi, lalu integrasikan backend/order/webhook yang teruji.

Belum menerima/mengakses credential, menghubungi pihak lain, mendaftarkan akun baru, mengubah pembayaran atau melakukan transaksi. Perubahan pada langkah ini hanya kajian dan dokumentasi.

## Persiapan rilis Play Store berbayar — 28 Oktober 2026

Status: **pengerjaan kandidat uji; belum siap produksi**. Pemilik mengonfirmasi rilis Android tetap berbayar dan aplikasi `com.cermatify.app` sudah dibuat di Play Console, tetapi produk pembayaran belum dibuat. Kajian GoPay/Midtrans tetap relevan untuk web; tidak menjadi pengganti Play Billing pada checkout Android ini.

- [x] Tambahkan dokumen privasi, syarat layanan, dan permintaan hapus akun tanpa login; tautkan dari pendaftaran, profil semua peran dan footer. Konten Flutter dan HTML mandiri bersumber dari `assets/legal/*.json`, regenerasi melalui `tool/generate_legal_pages.py`.
- [x] Sediakan tindakan email penghapusan akun beserta salin alamat bantuan. Jelaskan verifikasi, data terkait, pengecualian retensi dan perbedaan mengirim permintaan dengan penghapusan selesai. Penghapusan lintas Firebase/Cloudinary masih memakai operator dan perlu uji nyata.
- [x] Hapus fallback `dummyKuesioner` pada query gagal; tampilkan loading/error serta coba lagi. Tidak mengganti data gagal dengan testimoni atau konten fiktif pada rilis.
- [x] Siapkan checkout Play Billing untuk Android pada pendampingan dan kuesioner; harga dari Google Play dan paket Awal/Intensif mengikuti keputusan pemilik. QRIS/proof upload tidak ditampilkan pada kedua checkout Android ini.
- [x] Siapkan Functions Node 22 di `asia-southeast2`: intent dari katalog server, verifikasi Developer API, binding akun/produk/order, transaksi atomik dan idempotensi token, consumption backend, pemulihan pending melalui listener/RTDN serta pembatalan/refund tervalidasi. Tidak menaruh secret pada Flutter; penjualan default nonaktif. Pembuatan intent dibatasi 20/menit dan 100/hari per akun; quote harga tidak membuat intent.
- [x] Siapkan ledger 15% komisi/85% hak mentor, dana pending sampai layanan selesai, available, payout reserved, hold/debt untuk refund yang memerlukan rekonsiliasi. Biaya Google/pajak terpisah dari hak mentor dan memerlukan perhitungan margin.
- [x] Pindahkan pengajuan pencairan baru ke backend dengan reservasi, idempotensi, minimum Rp20.000, pelepasan dana saat ditolak dan catatan transfer selesai memakai referensi. Persetujuan admin tidak otomatis mengirim uang; transfer keluar masih manual.
- [x] Lindungi pesanan Play dari approval Firestore client lama serta tulis katalog/receipt/ledger dan withdraw baru dari backend tepercaya. Saldo legacy/historis tidak dihitung ulang otomatis.
- [x] Tambahkan uji akses dokumen publik/tampilan sempit serta pengujian keuangan: callback ganda, akun/token salah, pending, order-kuesioner atomik, komisi saat selesai, pencairan bersamaan, retry, referensi transfer dan refund/hold. Hasil sementara: 193 tes Flutter, 11 unit backend, 14 rules dan 13 integration test lulus; analyzer bersih setelah koreksi lint.
- [x] Siapkan template tiga produk Play, draft listing, inventaris Data safety/App access, skenario penerimaan, proses hapus akun dan migrasi di `docs/PLAY_STORE_RELEASE.md`.
- [x] Naikkan version code kandidat ke `1.0.0+2`; pertahankan upload key yang sudah ada.
- [x] Bangun ulang AAB/APK bertanda tangan dan web; validasi bundle, signature APK, ZIP alignment 16 KB, serta ELF 12 native libraries per artefak. Smoke test emulator 16 KB berhasil untuk landing/menu dan halaman hapus akun tanpa autentikasi. Hash artefak terbaru dan batas pengujian dicatat di `docs/PLAY_STORE_RELEASE.md`.
- [ ] Tinjau dokumen legal/identitas pengelola, tetapkan retensi per data, uji permintaan hapus akun sampai selesai dan publikasikan URL HTML aktif di Hosting.
- [ ] Buat produk Play `cermatify_mentoring_basic`, `cermatify_mentoring_intensive`, `cermatify_questionnaire`; cocokkan harga final, pajak, negara penjualan dan margin. Katalog publik lama Firebase masih Rp10.000–Rp20.000; migrasi paket web dan penegakan kuota sesi/chat/review belum selesai.
- [x] Konfirmasi status billing Firebase: pada 29 Oktober 2026 pemilik menyatakan masih Spark dan belum ingin mengaktifkan billing. Pertahankan keputusan ini sampai ada arahan baru.
- [ ] Deployment Functions/IAM/RTDN/katalog — ditunda mengikuti keputusan tetap Spark. Produk belum diaktifkan dan Functions/rules baru belum diterapkan. Client pencairan baru memerlukan backend baru sebelum dirilis; jangan menerapkan rules migrasi secara terpisah.
- [ ] Uji pembelian license tester dari track Play beserta pending, putus koneksi, refund dan pemulihan aplikasi tertutup. Siapkan monitoring/retry dan rekonsiliasi Voided Purchases/laporan Google berkala; job rekonsiliasi berkala belum dibuat.
- [ ] Audit pesanan/saldo/pencairan legacy, selesaikan migrasi approval manual yang masih memakai harga penuh, enforcement paket/reward, dan audit upload Cloudinary. Jalur legacy tidak boleh dipakai sebagai pengganti ledger baru.
- [ ] Uji semua alur dengan akun reviewer/mentor yang aman dan perangkat fisik ARM64, lengkapi screenshot/aset listing, Data safety, App access, content rating serta target umur.
- [ ] Jalankan closed testing sesuai syarat dashboard akun personal dan ajukan produksi setelah semua penghalang selesai. Tidak mengunggah AAB atau mempublikasikan aplikasi ke Play pada langkah ini.

## Tetap Spark — keputusan 29 Oktober 2026

- [x] Catat keputusan pemilik untuk belum mengaktifkan billing. Target rilis berbayar tetap berlaku; keputusan ini tidak mengubah aplikasi menjadi versi gratis.
- [x] Pertahankan pembayaran nonaktif dan kode backend sebagai persiapan lokal. Tidak mengganti verifikasi tepercaya dengan pemeriksaan pembayaran di client atau kembali ke QRIS pada Android.
- [ ] Lanjutkan pekerjaan yang tidak bergantung deployment Functions: UI/error handling, enforcement paket yang dapat diuji lokal, dokumen legal dan proses penghapusan akun, bahan Data safety/listing serta uji perangkat.
- [ ] Sebelum penjualan aktif, putuskan infrastruktur backend tepercaya yang dapat dioperasikan. Blaze belum disetujui; backend eksternal juga belum dipilih atau diimplementasikan. Tidak menganggap backend eksternal otomatis gratis.

Status rilis publik berbayar masih tertahan pada deployment/verifikasi pembayaran serta penghalang produk dan operasional yang tercatat di atas. Kandidat lokal bukan aplikasi berbayar yang siap dipublikasikan.

## Kelanjutan kesiapan Play Store — 1 November 2026

Target pemilik: aplikasi dapat diunggah dan digunakan publik. Status saat ini masih **kandidat lokal, belum rilis publik**. Catatan ini memperbarui status, tanpa mengganti jawaban pemilik terdahulu.

### Keputusan pemilik terbaru

- [x] Tetap Firebase Spark; kaji backend eksternal dahulu tanpa aktivasi biaya.
- [x] Identitas yang disampaikan pemilik: Windia dan Cermatify; disertakan pada draft kebijakan. Cocokkan dengan listing/identitas developer sebelum pengiriman.
- [x] Rilis pertama hanya untuk pengguna berusia **18 tahun ke atas**.
- [x] Klarifikasi informasi server: pemilik sempat memilih memiliki VPS, tetapi keterangan lanjut menyebut Firebase Google dan belum ada Docker. Server terpisah/SSH/runtime **belum terkonfirmasi**, sehingga tidak dilakukan deployment VPS dan tidak dianggap sudah tersedia.

### Implementasi dan pemeriksaan lokal

- [x] Tambahkan pelaporan pengguna/pesan dari chat, blokir/buka blokir, dan antrean laporan admin melalui akses cepat. Laporan merujuk pesan asli; identitas pelapor tidak dapat dibaca pengguna yang dilaporkan.
- [x] Terapkan blokir dua arah di Firestore rules untuk semua room antara dua akun; percakapan baru tidak bisa digunakan untuk melewati blokir. Pertahankan akses ke riwayat untuk pelaporan dan pembukaan blokir.
- [x] Admin dapat meninjau bukti, mencatat hasil, dan menonaktifkan akun; tindakan tidak dianggap sebagai refund atau transfer dana. Pembatasan akun memakai pemeriksaan `status` dan `accountStatus` yang konsisten pada area yang diperbarui.
- [x] Terapkan pernyataan usia 18+ dan persetujuan ketentuan terpisah pada pendaftaran, simpan versi/timestamp server, serta tampilkan pemeriksaan persetujuan untuk akun lama pada rute privat. Tidak mengumpulkan KTP/tanggal lahir atau menyetujui akun lama secara otomatis.
- [x] Tolak pesan/konten baru dan pembayaran baru tanpa persetujuan yang sesuai; perketat pemeriksaan akun admin/mentor nonaktif pada transaksi backend. Mentor dengan status selain `verified` tidak dianggap lolos verifikasi.
- [x] Perbarui dokumen legal dan HTML mandiri; dokumentasikan pengelolaan laporan dan inventaris penghapusan di `docs/MODERATION_RELEASE_CHECKLIST.md`. Belum mempublikasikan kebijakan baru.
- [x] Susun kajian backend tanpa Blaze di `docs/BACKEND_SPARK_OPTIONS.md`, termasuk batas Workers Free, ketidakcocokan Render Free untuk produksi, kebutuhan server Node, autentikasi, RTDN dan rekonsiliasi. Tidak membuat akun/menautkan kartu/menyimpan secret.
- [x] Analyzer bersih. Seluruh **199 tes Flutter** lulus; **26 tes terkait** diulang setelah perbaikan navigasi/lint dan lulus. **11 unit backend**, **15 integration test backend**, serta **21 tes rules** lulus pada emulator lokal, bukan Firebase produksi atau transaksi Google Play.
- [x] Bangun AAB kandidat `1.0.0+3` pada 1 November; validasi yang terhenti karena batas penggunaan alat dilanjutkan 2 November: bundletool, package/version code, tanda tangan dan alignment 16 KB lulus. Hash dicatat pada `docs/PLAY_STORE_RELEASE.md`. Kandidat ini belum mencakup perubahan pemisahan profil tanggal 2 November dan belum siap produksi.

### Penghalang rilis berikutnya, sesuai urutan

1. [ ] Pilih backend tepercaya yang benar-benar tersedia dan jalankan verifikasi/pencairan/rekonsiliasi di sana. Spark tetap dipertahankan; belum ada endpoint eksternal yang diimplementasikan/di-deploy. Checkout berbayar belum operasional.
2. [ ] Terapkan pemisahan profil publik dan privat ke lingkungan tujuan (kode/pembaca dan tes selesai 2 November; migrasi produksi belum). Selesaikan kuota paket, reward responden, ledger/approval legacy, dan audit unggahan.
3. [ ] Siapkan produk serta akses Google Play Developer API; uji pembelian/pending/cancel/refund/restore lewat track Play. Sediakan monitoring dan rekonsiliasi Voided Purchases yang dapat dioperasikan.
4. [ ] Terapkan rules, katalog dan client sebagai migrasi terkoordinasi setelah backend siap. Jangan deploy rules sekarang secara terpisah: terdapat migrasi withdrawal dan perubahan field persetujuan yang tidak cocok dengan client/rules lama.
5. [ ] Tetapkan retensi per jenis data dan operator moderasi/penghapusan; uji permintaan hapus akun sampai selesai; publikasi URL legal dan cek isi halaman sebenarnya.
6. [ ] Uji alur autentikasi, mentor, order, chat, kuesioner, moderasi dan blokir dengan akun uji pada lingkungan terpasang serta perangkat fisik. Tes lokal bukan pengganti uji tersebut.
7. [ ] Lengkapi Data safety, App access, target audience **18 and over**, content rating sesuai konten nyata, listing/aset/screenshot, dan closed testing bila diwajibkan dashboard. Jangan menyamakan target usia 18+ dengan rating konten dewasa otomatis.

Belum mengaktifkan biaya, mengubah data produksi, deploy rules/backend/Hosting, mengunggah AAB, melakukan pembelian, atau menerbitkan aplikasi. Persiapan publik penuh masih memerlukan penyelesaian penghalang di atas.

## Melanjutkan pekerjaan yang terhenti — 2 November 2026

- [x] Konfirmasi ulang situs `https://cermatify.com/` sudah tayang: HTTP 200, judul Cermatify, dan bootstrap Flutter terdeteksi. Pernyataan belum deployment merujuk **perubahan terbaru**, bukan belum pernah deploy. Pemeriksaan halaman publik tidak membuktikan versi aplikasi, rules/database, atau backend pembayaran yang aktif.

- [x] Selesaikan validasi AAB `1.0.0+3` yang terhenti karena batas penggunaan alat: paket/version code benar, bundletool validate dan signature valid, alignment 16 KB lulus pada 12 native libraries. Simpan salinan di `build/play-candidates/cermatify-1.0.0+3.aab`; hash/ukuran dicatat pada `docs/PLAY_STORE_RELEASE.md`.
- [x] Pisahkan `users` privat dari `publicProfiles` dengan daftar field eksplisit. Email/telepon/saldo/rekening/persetujuan tidak disalin; data akademik customer tidak masuk proyeksi. Baca `users` dibatasi pemilik dan admin aktif.
- [x] Migrasikan pencarian/detail mentor, nama lawan chat, nama customer pada pesanan mentor, pencarian admin bantuan dan alur kuesioner terkait. Hilangkan email pribadi dari detail mentor. Direktori customer tidak dibuka untuk pengguna umum.
- [x] Sinkronkan registrasi, edit profil/avatar, verifikasi/penonaktifan akun dan tindakan moderasi secara atomik. Rules menolak profil publik palsu/field tambahan serta perubahan profil sumber tanpa proyeksi yang sesuai.
- [x] Siapkan `functions/scripts/migrate-public-profiles.js`: default dry-run, target project eksplisit, penerapan memerlukan flag serta konfirmasi project yang sama, idempoten, dan tidak menulis `users`/Auth/saldo/pesanan. **Belum dijalankan ke produksi**, termasuk dry-run produksi.
- [x] Dokumentasikan migrasi dan penghapusan di `docs/PUBLIC_PROFILE_MIGRATION.md`; perbarui draft kebijakan privasi dan HTML lokal untuk perilaku profil baru.
- [x] Analyzer bersih; **202 tes Flutter**, **12 unit backend/CLI**, **25 tes rules**, **17 integration test backend** lulus. Ulangi **7 tes legal** setelah pembaruan dokumen dan semuanya lulus. Emulator memakai `demo-cermatify`, bukan data produksi.
- [x] Identifikasi kegagalan build baru: wrapper sempat berubah ke Gradle 9.7.1 yang tidak cocok dengan AGP 8.11.1. Simpan konfigurasi tersebut di `build/play-candidates/gradle-wrapper-9.7.1-before-compatibility-fix.properties`, lalu kembalikan wrapper ke Gradle 8.14 yang digunakan build berhasil sebelumnya. Tidak mengubah upload key atau package.
- [x] Selesaikan build dan validasi kandidat `1.0.0+4` yang memuat pemisahan profil: bundletool validate, package `com.cermatify.app`, version code `4`, signature dan alignment 16 KB pada 12 native libraries lulus. Ukuran 69.585.515 byte; SHA-256 `dbaf5a1cb537bfa9674e2707ffbac25d1e7d99ac81440b5a02a8092dd3cac08e`. Build masih memuat warning SDK/Kotlin dan fallback cache; tidak dianggap bebas warning atau siap produksi. APK belum dibangun ulang.
- [ ] Terapkan migrasi profil/client/rules secara terkoordinasi setelah backend dan penghalang rilis lain siap. Perubahan lokal ini belum melindungi data pada aplikasi produksi yang masih memakai rules lama.
- [ ] Tetapkan backend eksternal: tetap Spark dan tidak mengaktifkan biaya. VPS terpisah belum terkonfirmasi. Kajian Workers Free tersedia, tetapi belum dipilih/diimplementasikan dan tidak dianggap siap menerima pembayaran.

Pemisahan profil telah selesai di kode dan pengujian lokal; rollout produksi masih tertunda. Kuota paket, reward responden, rekonsiliasi/refund, audit saldo legacy, unggahan, penghapusan akun end-to-end dan checklist Play Console tetap mengikuti penghalang yang tercatat sebelumnya.

## Kelanjutan backlog arahan baru ? 2 November 2026

- [x] Audit source Flutter/GetX, Firestore Rules, alur web manual dan integrasi Play yang ada; dokumentasikan duplikasi, skema kriteria yang berbeda, kriteria tambahan yang belum ikut tersimpan, draft lintas akun dan ketergantungan reward.
- [x] Tambahkan langkah tautan kuesioner sebelum checkout Android. Sebelumnya cabang Android langsung memasang checkout tanpa kolom tautan. Validator HTTPS/batas panjang/tanpa kredensial juga dipakai pengajuan web aktif sebelum upload.
- [x] Hapus metode client yang mencoba mendaftar responden sekaligus menambah Rp100 sebelum validasi jawaban. Kartu menampilkan keadaan belum tersedia, loading/error/dokumen hilang; akses salin bagi pemilik/peserta lama tetap ada dan tidak menambah saldo. Hitungan dilabeli pendaftaran tercatat, bukan respons tervalidasi.
- [x] Satukan konten FAQ, perbarui judul pusat bantuan untuk seluruh pengguna, dan tampilkan informasi pertemuan daring pada detail mentor.
- [x] Tulis rancangan jadwal, seleksi mentor/portofolio/interview, reward serta saldo/pencairan dengan pembedaan status nyata dan kebutuhan backend; lihat docs/BACKLOG_UI_DESIGN.md.
- [x] `flutter analyze --no-pub`: No issues found. Seluruh `flutter test --no-pub --reporter expanded`: **210 tes lulus**, termasuk 8 tes tambahan untuk validasi URL, larangan enrollment/klaim yang belum tersedia, akses salin peserta/pemilik, dan layout 320/1024 px dengan teks 200%. Tes existing landing, navigasi, FAQ header serta pause/reduced motion testimoni ikut lulus.
- [x] `flutter build web --release --no-pub`: berhasil (54,8 detik), hasil di `build/web`. Pesan Wasm dry-run bersifat informatif; build JavaScript exit 0. Ini build lokal, bukan deployment.
- [ ] Uji perangkat Android/browser dengan akun dan backend nyata. Tes widget tidak membuktikan pembayaran atau respons eksternal berhasil.
- [ ] Konsolidasi katalog kriteria/formulir dan penyimpanan draft per akun; implementasi booking/interview; backend reward/empat saldo; aktivasi pembayaran dan rollout produksi tetap pekerjaan berikutnya.

Log verifikasi lokal: build/backlog-nov2-analyze.log, build/backlog-nov2-tests.log dan build/backlog-nov2-web.log. Kandidat AAB 1.0.0+4 sebelumnya tidak memuat perubahan backlog ini; belum dibuat AAB baru. Tidak ada perubahan rules/backend produksi, data transaksi, billing atau deployment Hosting pada kelanjutan ini.


## Bundle Android terbaru - 7 November 2026

- [x] Naikkan versi pubspec.yaml menjadi `1.0.0+5` untuk membuat AAB dari kode terbaru, termasuk perubahan backlog FAQ, tautan sebelum checkout Android dan status reward yang belum aktif.
- [x] Simpan bundle sebelumnya sebagai `build/play-candidates/cermatify-1.0.0+4.aab`.
- [x] `flutter analyze --no-pub`: No issues found; seluruh `flutter test --no-pub --reporter expanded`: **210 tes lulus**.
- [x] `flutter build appbundle --release --no-pub`: berhasil, Gradle 233,4 detik. File utama `build/app/outputs/bundle/release/app-release.aab`; salinan bernama versi `build/play-candidates/cermatify-1.0.0+5.aab`.
- [x] Bundletool validate lulus; manifest aktual: package `com.cermatify.app`, version name `1.0.0`, version code `5`, min SDK 24 dan target SDK 36.
- [x] Jarsigner: `jar verified`; pemeriksaan alignment 16 KB lulus untuk library 64-bit (8 library 64-bit dari 12 library native total). Warning signing self-signed/chain/timestamp dan perbedaan JarFile/JarInputStream masih muncul seperti kandidat sebelumnya; bukan klaim bebas warning.
- [x] Ukuran **69.603.014 byte**, SHA-256 **`63926c7bd73923d20b6171858bf6917d604baf6ac14b6ec5b22a84231b223fa5`**. Hash salinan kandidat cocok dengan file utama.
- [ ] Unggah melalui Play Console dan uji pemasangan/fungsional lewat Internal testing. Belum dilakukan pada tugas pembuatan bundle ini; kesiapan pembayaran/backend/migrasi produksi tetap mengikuti penghalang rilis terdahulu.

Log: `build/play-release-nov7-aab.log`, `build/play-release-nov7-analyze.log`, `build/play-release-nov7-tests.log`, `build/play-release-v5-bundle-validation.log`, `build/play-release-v5-manifest.xml`, `build/play-release-v5-signature.log`, `build/play-release-v5-native.json`. Build masih memuat warning migrasi Kotlin dan versi SDK XML. Tidak mengubah signing key, melakukan deploy Hosting/backend/rules, atau mengaktifkan biaya. AAB ini menggantikan kandidat +4 sebagai bundle lokal terbaru, belum membuktikan penerimaan Google Play.


## Kategori lomba, pencarian pilihan dan privacy policy - 7 November 2026

Arahan: tambahkan kategori pada kompetisi/pencarian mentor, ubah select panjang menjadi pilihan yang dapat dicari dan tetap memiliki daftar, serta siapkan kebijakan privasi. Jawaban pemilik pada 7 November 2026: **chat/dokumen layanan disimpan 1 tahun setelah layanan selesai**. Jawaban asli sebelumnya tidak diubah.

- [x] Tambahkan skema `competitionCategories/{id}` berisi nama, status aktif dan timestamp; tambahkan field opsional `layanan.competitionCategoryId` untuk layanan `complink`. ID layanan, relasi mentor, harga, order dan saldo tetap dipertahankan.
- [x] Tambahkan tab **Kategori lomba** pada Master Data admin, form tambah/edit, arsip dan aktivasi kembali. Hubungkan layanan kompetisi ke kategori melalui select yang dapat dicari. Arsip mempertahankan referensi layanan lama, bukan menghapus kategori.
- [x] Tambahkan urutan **kategori lomba -> cabang/layanan -> pencarian mentor**. Semua kategori tetap menyertakan data lama; Belum dikategorikan memudahkan pengelompokan bertahap. Perubahan kategori/reset data mengosongkan pilihan cabang yang tidak lagi sesuai.
- [x] Implementasikan pilihan dengan pencarian dan daftar pada discovery mentor Paper/Competition, register/edit profil serta filter admin terkait. Pilihan mengembalikan ID, bukan teks bebas; mengetik atau membatalkan tidak mengubah data.
- [x] Tambahkan pencarian pada daftar checkbox layanan mentor saat register/edit profil. Centang tetap dipertahankan walaupun item tidak termasuk hasil pencarian.
- [x] Lindungi katalog kategori dengan rules admin aktif, allowlist, validasi nama/timestamp dan larangan delete; validasi layanan menolak kategori palsu/tidak aktif/tipe selain kompetisi. Relasi lama dan layanan tanpa kategori tetap kompatibel.
- [x] Lengkapi `assets/legal/privacy.json`, `docs/PRIVACY_POLICY.md` dan `web/legal/privacy.html` dengan pengelola/kontak, data/tujuan, kategori/pencarian lokal, akses gambar, data teknis/perangkat, Google/Firebase/Cloudinary/Play, keamanan, hak dan penghapusan akun.
- [x] Terapkan keputusan retensi **1 tahun** untuk chat/dokumen setelah layanan terkait terakhir selesai, dengan permintaan penghapusan lebih awal dan pengecualian terbatas untuk sengketa/transaksi/keamanan. Kebijakan mengungkap bahwa penghapusan saat ini melalui pemeriksaan pengelola, belum job otomatis.
- [x] Dokumentasikan skema, langkah admin, rollout dan tes manual pada `docs/COMPETITION_CATEGORIES.md`; prosedur retensi/penghapusan dan publikasi privacy policy pada `docs/PRIVACY_OPERATIONS.md`.
- [x] Analyzer **No issues found**; seluruh **218 tes Flutter lulus**, termasuk 8 tes tambahan untuk filter kategori, pencarian/pemilihan ID, pembatalan, reset dependensi, multi-select dan layout layar kecil/teks 200 persen. **29 tes Firestore Rules lulus** di emulator `demo-cermatify`, termasuk 4 tes kategori/relasi baru. Tidak menggunakan transaksi/data produksi.
- [x] `flutter build web --release --no-pub`: berhasil, kompilasi akhir 59,6 detik; hasil di `build/web`. Pesan Wasm dry-run informatif, exit code 0. Ini build lokal dan belum deployment.
- [ ] Terapkan katalog/client/rules pada lingkungan tujuan secara terkoordinasi dengan migrasi profil publik dan backend sebelumnya; isi kategori sebenarnya lewat admin. Tidak melakukan seed otomatis atau perubahan database produksi pada tugas ini.
- [ ] Publikasikan HTML privacy policy terbaru pada URL publik dan cocokkan Data safety/URL Play Console. Isi terbaru belum dianggap tayang hanya karena domain sudah aktif.
- [ ] Tetapkan petugas pemeriksaan retensi bulanan, uji penghapusan Firestore/Cloudinary end-to-end dan siapkan otomasi retensi. Durasi numerik data transaksi/laporan/backup masih perlu ditetapkan terpisah; tidak menyamakan seluruh data dengan chat/dokumen.
- [ ] Uji akun admin/customer/mentor pada perangkat/browser nyata. Build AAB berikutnya harus menggunakan version code di atas 5; bundle +5 sebelumnya tidak memuat kategori/select/privasi terbaru ini.

Log: `build/categories-nov7-analyze.log`, `build/categories-nov7-tests.log`, `build/categories-nov7-rules.log`, `build/categories-nov7-web.log`. Tidak melakukan deploy Hosting/rules/backend, tidak mengubah billing, tidak menjalankan migrasi produksi dan tidak mengunggah AAB. File panduan baru di docs mengikuti pengecualian docs/ yang sudah ada pada .gitignore; sumber kebijakan JSON/HTML dan kode fitur tetap berada pada berkas proyek yang dilacak.


## Pengelompokan layanan bernama Competition - 7 November 2026

Arahan pemilik: baca daftar layanan aktual dan berikan kategori lomba yang menjelaskan bidang kompetisinya agar pemilihan mentoring lebih mudah dipahami.

- [x] Baca katalog produksi proyek cermatify melalui sesi Firebase CLI, tanpa mencetak credential. Ditemukan 15 layanan: 12 bernama Competition, 1 Olimpiade dan 2 layanan Paper; semua 12 Competition belum memiliki kategori dan kategori belum tersedia.
- [x] Siapkan pemetaan 4 kelompok: Desain & Media Kreatif (UI/UX Design, Poster, Desain Grafis, Infographics, Videografi); Bisnis & Kewirausahaan (Business Case, Business Plan); Karya Tulis & Penelitian (Essai, Paper, LKTI); Debat & Public Speaking (Debate, Speech).
- [x] Dry-run produksi: 4 dokumen kategori baru dan 12 field competitionCategoryId direncanakan, tanpa nama Competition yang tidak dikenali. Nama, harga Rp20.000, ID layanan, relasi mentor, pesanan dan saldo tidak masuk perubahan.
- [x] Siapkan functions/competition-categories.js serta functions/scripts/categorize-competition-services.js: default dry-run, target eksplisit, konfirmasi project pada apply, snapshot wajib, updateMask hanya field kategori, precondition versi/exists, commit atomik dan verifikasi field lama setelah tulis. Rerun melewati layanan yang sudah berkategori; nama tidak dikenal dan field invalid dilaporkan tanpa ditimpa.
- [x] Tambahkan label kategori spesifik pada kartu layanan admin, pilihan cabang dan filter hasil mentor. Nama layanan asli tetap dipakai untuk pencocokan mentor; tampilan kartu sempit tidak overflow.
- [x] Analyzer bersih; seluruh **219 tes Flutter lulus**, **17 unit test backend/CLI lulus**, dan **1 integration test katalog lulus** di namespace emulator demo-competition-categories. Integration test meliputi dry-run tidak menulis, apply atomik, idempotensi, data Olimpiade/harga tidak berubah, serta abort precondition ketika data diubah bersamaan.
- [x] Build web release terbaru label kategori berhasil (50,7 detik), exit code 0; hasil di build/web. Belum deploy Hosting.
- [x] Terapkan pemetaan pada Firebase produksi setelah pemilik menjawab **Setuju, terapkan 4 kategori dan 12 layanan**. Penolakan auto-review sebelumnya terselesaikan dengan persetujuan eksplisit ini. Apply berhasil: 4 kategori dibuat dan competitionCategoryId diisi pada 12 layanan, lalu diverifikasi melalui pembacaan ulang.
- [x] Baca rules produksi sebagai pembanding: belum ada match competitionCategories atau publicProfiles. Tidak melakukan deploy rules atau mengubah akses data; peluncuran client/akses katalog masih memerlukan rollout yang telah dicatat sebelumnya.
- [x] Dokumentasikan rencana nyata, batas izin dan pemulihan berbasis snapshot pada docs/COMPETITION_CATEGORIZATION.md. Snapshot katalog dan rules hanya disimpan lokal di build/competition-catalog; bukan ekspor akun/data transaksi.

Log: build/competition-catalog-dry-run.log, build/competition-catalog-unit.log, build/competition-catalog-integration.log, build/competition-labels-analyze.log, build/competition-labels-tests.log dan build/competition-labels-web.log. Tidak menjalankan deploy Hosting, backend, rules, migrasi profil atau unggahan AAB pada tugas ini. Status penulisan katalog harus diperbarui setelah keputusan pemilik dan hasil penerapan benar-benar diperiksa.


### Penerapan kategori yang disetujui pemilik - 7 November 2026

- [x] Terima persetujuan eksplisit pemilik untuk 4 kategori dan 12 layanan di Firebase produksi, tanpa perubahan harga/nama/ID/mentor/order/saldo.
- [x] Ulangi dry-run sebelum apply: target tetap 4 kategori dan 12 layanan, distribusi kelompok sesuai pemetaan yang disetujui.
- [x] Apply atomik berhasil pada project cermatify. Snapshot wajib disimpan sebelum commit dan snapshot hasil disimpan setelah verifikasi.
- [x] Pembacaan ulang: **Desain & Media Kreatif 5**, **Bisnis & Kewirausahaan 2**, **Karya Tulis & Penelitian 3**, **Debat & Public Speaking 2**. Seluruh 12 Competition memiliki hubungan kategori.
- [x] Bandingkan seluruh 15 layanan sebelum/sesudah: tepat 12 field competitionCategoryId berubah; seluruh field lain tetap identik, termasuk nama dan harga. Tiga layanan lainnya tidak berubah.
- [x] Jalankan dry-run verifikasi setelah apply: 0 category writes dan 0 services linked baru; 12 layanan dilaporkan already-assigned. Tidak menulis ulang kategori/relasi yang sudah selesai.
- [x] Peluncuran label/filter UI dan akses katalog client selesai pada rollout Hosting/rules 8 November 2026, setelah persetujuan terpisah pemilik untuk migrasi profil, pengamanan rules dan publikasi. Empat kategori tetap dapat dibaca publik; aktivasi pembayaran tetap terpisah. Lihat catatan deployment terbaru di akhir file.

Bukti: build/competition-catalog-approved-dry-run.log, build/competition-catalog-apply.log, build/competition-catalog-verified-dry-run.log, build/competition-catalog/verification-summary.json. Snapshot sebelum dan sesudah tercantum pada ringkasan verifikasi. Perubahan produksi pada tugas ini terbatas pada empat dokumen kategori dan field kategori 12 layanan yang disetujui.


## Halaman daftar mentor - selesai 8 November 2026

Arahan pemilik: perbagus halaman daftar mentor, cantumkan manfaat dan persyaratan, dengan tema yang tetap dekat dengan login. Pengerjaan dimulai 7 November dan diselesaikan 8 November 2026 setelah proses alat sempat tertahan.

- [x] Tambahkan panel rekrutmen khusus mentor dengan palet biru, gradien lembut, radius membulat, logo dan ilustrasi banner2 yang sama dengan keluarga halaman login. Kedua panel diselaraskan dari atas agar ilustrasi tidak berada jauh di tengah formulir panjang.
- [x] Cantumkan manfaat: dampak pendampingan, pengalaman membimbing, serta peluang pendapatan sesuai layanan tanpa menjanjikan jumlah sesi atau penghasilan.
- [x] Cantumkan persyaratan: usia 18+, kompetensi bidang, profil/LinkedIn serta minimal satu bukti kompetensi yang relevan, peninjauan dan interview. Semester 5 dijelaskan sebagai acuan pengalaman, bukan syarat mutlak. Sertakan batas integritas akademik dan kontak tim untuk latar belakang nonmahasiswa yang belum sesuai formulir.
- [x] Bagi formulir menjadi empat kelompok: Informasi akun, Latar belakang akademik, Keahlian & layanan, Persetujuan. Pindahkan persetujuan usia mentor ke bagian akhir, berdekatan dengan syarat/privasi, tanpa mencentang otomatis atau mengubah kewajiban validasinya.
- [x] Ubah tombol mentor menjadi **Kirim pengajuan mentor**, dengan status loading yang menonaktifkan tombol. Tinggi tombol mengikuti pembesaran teks; jelaskan akses mentor diberikan setelah pengajuan disetujui.
- [x] Pertahankan kontrak field, controller, rules dan proses peninjauan yang ada. Layout login memakai opsi default ResponsiveAuthShell seperti sebelumnya; halaman mentor memakai panel/alignTop khusus. Tidak menambahkan janji slot otomatis, interview otomatis atau pencairan otomatis.
- [x] Pada ponsel/tablet, manfaat dan persyaratan dapat dibuka pada panel ringkas sebelum formulir; pada desktop, informasi lengkap berada di panel kiri. Judul layanan dan nama brand memiliki batas lebar yang benar saat teks diperbesar.
- [x] Analyzer **No issues found**; seluruh **232 tes Flutter lulus**, termasuk 13 tes baru untuk layout mentor pada 320/375/768/1024/1440 px dan teks 100%/200%, keselarasan panel panjang, pembukaan persyaratan mobile, serta tombol nonaktif saat loading. Tes layout login sebelumnya ikut lulus.
- [x] Build web release aplikasi utama berhasil (kompilasi terakhir 95,4 detik), hasil di build/web. Log: build/mentor-register-analyze.log, build/mentor-register-tests.log, build/mentor-register-layout-tests.log dan build/mentor-register-web.log.
- [ ] Pemeriksaan visual/interaksi browser nyata belum lulus. Browser-use dicoba dua kali tetapi kernel/helper gagal; renderer Chrome headless lokal menghasilkan halaman kosong saat bootstrap Firebase, sehingga screenshot tersebut tidak dipakai sebagai bukti UI. Tes widget/build tidak dianggap bukti E2E pendaftaran.
- [ ] Deploy perubahan UI dan buat AAB baru bila diperlukan. Tidak melakukan deploy Hosting/rules/backend, mengunggah AAB, mengirim formulir, menyetujui usia atau membuat akun pada tugas desain ini.

Berkas utama: lib/app/modules/register/views/register_view.dart, lib/app/modules/register/widgets/mentor_registration_content.dart, lib/app/data/widgets/responsive_layout.dart dan test/mentor_registration_layout_test.dart. Panduan: docs/MENTOR_REGISTRATION_UI.md. Jawaban asli pemilik tetap dipertahankan.


## Daftar layanan saat pencarian mentor diklik - 8 November 2026

Arahan pemilik: tampilkan daftar layanan ketika kolom pencarian dipilih agar mentor tidak perlu menebak kata kunci.

- [x] Temukan penyebab daftar kosong sebelum mengetik: availableLayanan langsung mengembalikan daftar kosong ketika bidang mentor belum dipilih, dan pemuatan layanan sebelumnya menunggu query kampus/jurusan yang memakai catch bersama.
- [x] Tampilkan seluruh layanan Paper/Competition yang valid sebelum bidang ditentukan; pilihan pertama menentukan bidang mentor secara otomatis. Pilihan berikutnya tetap mengikuti satu bidang, dan pilihan manual bidang masih tersedia.
- [x] Pertahankan daftar checkbox saat kolom kosong/diklik; tambahkan jumlah layanan tersedia, label Cermat Paper/Competition, petunjuk memilih langsung atau mencari, serta tombol hapus pencarian untuk kembali melihat seluruh pilihan tanpa menghapus centang.
- [x] Pisahkan pemuatan katalog layanan dari data akademik. Gunakan status loading, error dan muat ulang yang berbeda dari daftar kosong atau hasil pencarian tanpa kecocokan. Permintaan katalog bersamaan memakai future yang sama; kegagalan tidak diganti data contoh.
- [x] Terapkan konsisten di pendaftaran dan edit profil. Pengiriman pengajuan/penyimpanan profil mentor ditahan saat katalog masih dimuat atau gagal dimuat agar pilihan tidak disimpan dari keadaan data yang belum siap.
- [x] Analyzer No issues found; seluruh **240 tes Flutter lulus**, termasuk 8 tes tambahan untuk pilihan sebelum role, penentuan role dari layanan yang valid, daftar saat fokus tanpa mengetik, tombol hapus yang mempertahankan centang, perbedaan loading/error/kosong/tidak cocok, retry dan teks 200 persen di layar sempit.
- [x] Build web release terakhir perubahan daftar layanan berhasil (46,0 detik), exit code 0; hasil di build/web. Ini build lokal, belum deployment.
- [ ] Periksa perilaku pada browser/perangkat dengan akun uji bila lingkungan siap. Tes widget tidak dianggap bukti pengajuan akun atau edit produksi berhasil.

Log: build/mentor-service-search-analyze.log, build/mentor-service-search-focused-tests.log, build/mentor-service-search-tests.log, build/mentor-service-search-web.log. Tidak melakukan perubahan skema database, penulisan produksi, deploy Hosting/rules/backend, atau pembuatan AAB pada tugas ini. File utama: searchable_service_checklist.dart, mentor_service_options.dart, RegisterController/ProfileController dan dua view terkait. Jawaban asli pemilik tetap dipertahankan.


## App Bundle terbaru - 8 November 2026

- [x] Naikkan pubspec.yaml menjadi **1.0.0+6**; package tetap **com.cermatify.app**, signing release memakai konfigurasi yang sudah ada.
- [x] Build `flutter build appbundle --release --no-pub` berhasil, Gradle 209,8 detik. Bundle memuat kategori/label lomba, privacy policy terbaru, desain daftar mentor dan perbaikan daftar/pencarian layanan.
- [x] Validasi bundletool lulus; manifest aktual version code 6, version name 1.0.0, min SDK 24 dan target SDK 36.
- [x] Jarsigner menyatakan jar verified. Pemeriksaan alignment 16 KB lulus untuk 8 library 64-bit dari 12 library native total. Warning self-signed/chain/timestamp dan metadata JarFile/JarInputStream tetap muncul seperti kandidat sebelumnya; bukan klaim bebas warning atau diterima Play.
- [x] File utama: build/app/outputs/bundle/release/app-release.aab. Salinan untuk diunggah: **build/play-candidates/cermatify-1.0.0+6.aab**. Ukuran **69,778,511 byte**; SHA-256 **28b131ea3ffbb50e5abc21cc46d52084c27dcfaee8f54b7725e64f6bee7baee8**. Hash salinan cocok dengan file utama.
- [x] Kode yang dibundle memakai hasil pengujian pencarian layanan terakhir: analyzer bersih dan 240 tes Flutter lulus. Pada tugas pembuatan bundle ini hanya versi dinaikkan; tidak mengulang tes yang sama tanpa perubahan logika.
- [x] Jelaskan kepada pemilik: nama file AAB boleh dipertahankan/diganti; Google Play menggunakan versionCode dalam manifest dan setiap unggahan pembaruan memerlukan kode versi yang belum digunakan. File bernama versi memudahkan pemilihan artefak.
- [ ] Unggah ke Play Console dan uji melalui jalur testing. Belum dilakukan pada tugas ini. Prasyarat backend berbayar, akses kategori/profil publik dan rollout produksi tetap mengikuti catatan sebelumnya.

Log: build/play-release-nov8-v6-aab.log, build/play-release-v6-bundle-validation.log, build/play-release-v6-manifest.xml, build/play-release-v6-signature.log, build/play-release-v6-native.json dan build/play-release-v6-metadata.json. Kandidat +5 tetap tersedia sebagai arsip. Tidak deploy Hosting/rules/backend, mengubah data produksi/billing, atau mengunggah AAB pada tugas pembuatan bundle ini.


## Deployment Hosting terbaru - selesai 8 November 2026

Arahan pemilik: push perubahan terbaru ke Firebase Hosting. Setelah pratinjau dan persetujuan eksplisit pemilik, migrasi profil minimum, pengamanan rules dan publikasi live selesai. **https://cermatify.com** dan **https://cermatify.web.app** memakai build terbaru; verifikasi selesai sekitar **10.14 WIB**.

- [x] Build aplikasi utama release berhasil (56,6 detik), base href /, CLOUDINARY_CLOUD_NAME=rgovyuw1 dan CLOUDINARY_UPLOAD_PRESET=flutter_upload sesuai deployment Hosting sebelumnya. App Check tetap mengikuti pengecualian yang sudah disetujui; enforcement/billing tidak diubah.
- [x] Terbitkan channel Hosting sementara **nov8-review**, berlaku 1 hari: https://cermatify--nov8-review-s30vdeiw.web.app . Ini pratinjau, bukan penggantian cermatify.com.
- [x] Verifikasi HTTP 200 dan SHA-256 yang cocok dengan build lokal pada /, /main.dart.js, /legal/privacy.html dan /legal/delete-account.html di pratinjau.
- [x] Baca source rules dan agregat jumlah dokumen, tanpa mengekspor profil: **users 60**, **publicProfiles 0**, **competitionCategories 4**. Ada **2 admin aktif** dan 0 admin aktif yang disabled; keduanya memenuhi pemeriksaan admin rules baru.
- [x] Temuan sebelum deployment: rules lama adalah catch-all **allow read, write: if true**, bukan pembatasan per koleksi. Tidak adanya match publicProfiles/category pada rules lama tidak berarti koleksi ditolak. Rules terbuka tersebut kini telah diganti; publicProfiles sudah diisi agar client baru dapat menemukan direktori mentor dan nama partner akun lama.
- [x] Rencana preflight awal yang menyalin payload profil ke snapshot lokal ditolak auto-review. Ganti dengan agregat hitungan dan metadata rules; tidak ada payload profil yang disalin. Snapshot yang disimpan hanya source rules dan metadata release/hasil pemeriksaan.
- [x] Perbarui skrip migrasi agar membaca ID akun dan hanya field proyeksi lewat select/field mask; email, telepon, saldo, rekening dan metadata persetujuan tidak diminta dari sumber privat. Data diproses di memori dan output hanya hitungan; tidak mengekspor profil. Sesi CLI bisa digunakan di memori tanpa file secret.
- [x] Uji perubahan operator secara lokal: **20 unit test** lulus setelah perbaikan autentikasi CLI, **29 rules test** dan **18 integration test** lulus di emulator, termasuk idempotensi dan sumber users tidak berubah. Kode Flutter tetap memakai hasil sebelumnya 240 tes lulus.
- [x] Simpan metadata versi live sebelum perubahan: sites/cermatify/versions/a6a8304593f4a2c9. Simpan source rules lama untuk audit; jangan menjadikan rules terbuka tersebut rollback otomatis.
- [x] Terima persetujuan eksplisit pemilik melalui chat: **Setuju: migrasi profil, amankan rules, lalu publish**. Persetujuan meliputi proyeksi minimum tanpa kontak/keuangan, penutupan akses anonim dan penolakan perubahan saldo/withdraw langsung dari client. Backend pembayaran tetap tidak diaktifkan.
- [x] Perbaiki akar kegagalan autentikasi operator: Admin SDK Firestore menolak credential object khusus; gunakan Cloud Firestore client dengan GoogleAuth/OAuth dari sesi Firebase CLI di memori, mengikuti expiry token tanpa file secret. Dry-run produksi berhasil, lalu **60 publicProfiles dibuat**, 0 profil lama diubah dan 0 sumber hilang. Skrip tidak menulis users/Auth/pesanan/saldo.
- [x] Pemeriksaan ulang produksi: **created 0, changed 0, unchanged 60, missing 0**. Agregat akhir **users 60, publicProfiles 60, competitionCategories 4**. Tidak ada payload profil yang diekspor; sumber privat tidak ditulis oleh migrasi.
- [x] Deploy hanya **firestore:rules**, kompilasi berhasil; ruleset aktif **projects/cermatify/rulesets/f0fa2f14-e131-44da-b6bb-de1659a3aa18**. Source rules produksi cocok dengan firestore.rules lokal (SHA-256 ternormalisasi **9e0f134d1f48ac912e7f1baee3fb10a44b22405900587b3c447b345624e973ff**).
- [x] Deploy hanya **hosting**, 58 file, versi live **sites/cermatify/versions/e5a66bc5157be477**. Tidak menjalankan deploy Functions, mengaktifkan billing atau mengubah App Check enforcement.
- [x] Verifikasi kedua domain: /, /main.dart.js, /legal/privacy.html dan /legal/delete-account.html semuanya **HTTP 200** dan **SHA-256 cocok dengan artefak lokal**. Privacy policy publik: https://cermatify.com/legal/privacy.html ; halaman hapus akun: https://cermatify.com/legal/delete-account.html .
- [x] Verifikasi rules produksi melalui query agregat tanpa login: **users 403**, **publicProfiles 403**, **competitionCategories 200 dengan 4 kategori**. Tidak melakukan percobaan penulisan berbahaya pada data produksi.
- [ ] Uji login/register/mentor/chat/admin dengan akun uji setelah cutover. Backend pembayaran dan withdraw belum diaktifkan; rules baru menolak perubahan saldo/withdraw langsung dari client. Tidak menjanjikan transaksi aktif dari keberhasilan Hosting.

Bukti: build/hosting-nov8-build.log, build/hosting-nov8-preview-deploy.log, build/hosting-nov8/preflight-counts.json, build/hosting-nov8/preview-verification.json, build/hosting-nov8/live-release-before.json, build/hosting-nov8/rules-before.json, build/hosting-nov8-unit.log dan build/hosting-nov8-emulator.log. Hasil produksi: build/hosting-nov8-profile-dry-run.log, build/hosting-nov8-profile-apply.log, build/hosting-nov8-profile-post-dry-run.log, build/hosting-nov8-rules-deploy.log, build/hosting-nov8-live-deploy.log dan build/hosting-nov8/live-verification.json. Keberhasilan Hosting dan pemeriksaan akses ini bukan bukti pengujian login/transaksi nyata; pengujian akun tetap terbuka pada checklist di atas.


## Keamanan Data Play Console - CSV impor 24 November 2026

- [x] Temukan ekspor pemilik di Downloads/data_safety_export.csv; salinan bernama (1) memiliki SHA-256 identik. Sumber dipertahankan utuh.
- [x] Audit ulang kode Flutter 1.0.0+6, jalur native Android, dependensi/manifest release, dokumentasi Google/Firebase/Cloudinary dan dua URL legal publik. Tidak memakai jawaban chat lama sebagai pengganti bukti kode.
- [x] Siapkan outputs/data-safety-2026-11-24/data_safety_import_cermatify.csv dengan 782 baris dan 5 kolom asli. Hanya 84 sel Response value diubah. Metode akun memakai email/sandi, enkripsi pengiriman dipilih ya, dan detail 16 jenis data dilengkapi.
- [x] Tambahkan info pribadi lain dan info keuangan lain untuk data akademik/demografi serta rentang penghasilan responden. Pertahankan relasi percakapan sebagai Kontak. Hapus kategori isi email, video, file/dokumen umum, kalender dan crash log yang tidak ditemukan pada jalur native saat ini.
- [x] Catat inferensi SDK pada outputs/data-safety-2026-11-24/catatan_import.txt: perkiraan lokasi dari pemrosesan CDN/Cloudinary standar, diagnostik dari metadata teknis SDK, ID instalasi dari callable Functions. Hubungan penyedia layanan dan transfer yang diminta pengguna menjadi dasar pengecualian Dibagikan.
- [x] Validasi lokal setelah ekspor: baris/kolom, keunikan ID, kolom metadata tetap identik, satu metode akun, kontrol wajib/opsional dan tujuan lengkap pada kategori terpilih, detail kategori tak terpilih kosong, sumber tetap sama. Bukti build/data-safety-2026-11-24/validation.json.
- [ ] Pemilik mengimpor CSV ke Play Console, memeriksa Pratinjau, dan menyimpan/mengirim deklarasi setelah meninjau asumsi konfigurasi Cloudinary serta praktik pembagian/penghapusan nyata. Penerimaan impor, lalu lintas perangkat dan operasi backend/penghapusan manual belum diuji pada tugas CSV ini.


## QRIS terbaru dan tujuan Chat admin - 28 November 2026

Arahan pemilik: perbarui QR memakai PDF terbaru, arahkan Chat admin ke akun Admin Cerma, kemudian minta konfirmasi sebelum deploy dan build terbaru.

- [x] Periksa PDF QR_CERMATIFY_1794218822.pdf. Merchant CERMATIFY, NMID ID1026635396645, kota PEKANBARU. Ekstraksi QR langsung dari image PDF mempertahankan pola asli; tambahkan margin putih untuk pemindaian. Aset assets/images/qris_cermatify.png berukuran 497x497, SHA-256 5e086e221968aa241348a9ccf99c2b3bb4bcdc2c4a47a94346091a4ad9b28785.
- [x] Verifikasi payload QR dari render halaman PDF dan aset akhir identik, CRC 03AC valid, QR statis tanpa nominal tertanam. Decode berhasil pada ukuran 160/200/240/320/497 piksel. Tidak melakukan transaksi uang nyata. Bukti build/qr-admin-nov28/qr-verification.json.
- [x] Ganti ketiga referensi QR lama dengan widget bersama PaymentQrCode pada kartu pembayaran, dialog pembayaran kuesioner dan formulir Sourcelink. Tampilkan nama merchant dan NMID sebagai teks. Hapus aset QR lama agar tidak ikut dipaketkan kembali. Perbaiki pembungkusan teks total pembayaran pada lebar sempit dengan ukuran teks 200%.
- [x] Baca hanya field minimum profil publik admin melalui query read-only. Dua admin ditemukan; akun bantuan yang dipilih untuk maksud Admin Cerma bernama **Admin Cermatify**, UID **g3occztTisTlws3CD4HEroavk3J2**, role admin, status active dan accountStatus active. Pemilihan ini akan ditunjukkan kepada pemilik saat konfirmasi.
- [x] Perbarui openAdminChat agar mengambil profil bantuan berdasarkan UID tersebut dan memeriksa role/status. Akun yang tidak tersedia, akun sendiri atau sesi berganti tidak mengalihkan bantuan ke admin lain. Pembuatan room mempertahankan pola ID serta merge agar riwayat percakapan tetap tersedia.
- [x] Tambahkan regresi pemilihan penerima bantuan ketika ada beberapa admin, status nonaktif, akun tidak ditemukan, perubahan nama, sesi kosong/self-chat dan kegagalan jaringan. Uji tampilan QR pada lebar 320/1024 piksel dengan teks 200%.
- [x] flutter analyze --no-pub bersih dan **251 tes Flutter lulus**. Bukti build/qr-admin-nov28/analyze-final.log dan build/qr-admin-nov28/flutter-tests.log. Pengujian kode/asset dilakukan lokal; belum mengirim pesan chat produksi atau menguji pembayaran nyata.
- [x] Terima konfirmasi pemilik melalui chat: **oke lanjutkan terimakasih**. Persetujuan meliputi deploy Firebase Hosting dan build App Bundle terbaru dengan tujuan Chat admin ke Admin Cermatify yang telah ditunjukkan.
- [x] Naikkan versi dari 1.0.0+6 menjadi **1.0.0+7** agar versionCode baru berbeda dari bundle sebelumnya.
- [x] **Lanjutan 30 November 2026:** build Flutter Web release 1.0.0+7 berhasil (244,1 detik), lalu deploy hanya Hosting berhasil: 59 file, versi live **sites/cermatify/versions/d59752ed736fab54** pada 09.44 WIB. Verifikasi 12 artefak di cermatify.com dan cermatify.web.app: halaman utama, main.dart.js, version.json, QR baru, privacy policy dan halaman hapus akun semuanya HTTP 200 dan SHA-256 cocok dengan build lokal. QR lama tidak ada dalam build, UID bantuan yang disepakati ada dalam JavaScript. Bukti build/qr-admin-nov28/web-build-nov30.log, hosting-deploy-nov30.log dan hosting-verification.json.
- [x] **30 November 2026:** build App Bundle release **1.0.0+7** berhasil (1.483,2 detik). Salinan siap dipilih di build/play-candidates/cermatify-1.0.0+7.aab, ukuran **69.676.474 byte**, SHA-256 **42697b79aa2a643c2194579224508dc1abb95cadb8c57d806e51e2f2fb51876e**. Package com.cermatify.app, min SDK 24, target SDK 36. Bundletool validate dan jarsigner lulus, fingerprint sertifikat sama dengan +6; 8 library 64-bit lulus alignment 16 KB dan konfigurasi bundle PAGE_ALIGNMENT_16K. QR baru cocok dengan aset yang disetujui, QR lama tidak ada dalam bundle. Bukti build/qr-admin-nov28/aab-metadata.json, aab-manifest.xml, aab-config.json, aab-native.json, aab-signature.log dan aab-build-nov30.log. Warning KGP/SDK dan sertifikat self-signed/tanpa timestamp/JarInputStream tetap tercatat; belum mengunggah bundle ini ke Console atau menguji pembayaran nyata.
- [x] Siapkan catatan rilis Bahasa Indonesia di build/play-candidates/cermatify-1.0.0+7-notes-id.txt.

## Materi listing Google Play Console - 30 November 2026

Arahan pemilik: fokus pada pengisian listing Console yang dikirim melalui screenshot, siapkan seluruh materi, dan gunakan video YouTube jjTW8p7xo5s.

- [x] Periksa spesifikasi resmi Google Play untuk teks, ikon, gambar fitur, screenshot dan video. Bedakan rekomendasi promosi dari isian wajib; tidak membuat gambar untuk form faktor yang belum disiapkan.
- [x] Siapkan nama Cermatify (9/30), deskripsi singkat (72/80), deskripsi lengkap (1.779/4.000), kontak/legal, URL video reguler dan teks alternatif dalam outputs/play-store-2026-11-30. Copy menyebut tiga layanan yang disepakati, batas 18+ dan tahap pengujian, tanpa mengklaim pembayaran otomatis aktif.
- [x] Salin ikon proyek 512x512 PNG RGBA tanpa mengubah gambar. Buat gambar fitur 1024x500 PNG RGB melalui HTML/SVG dengan warna biru dan font Poppins yang sesuai; sertakan sumber edit dan lisensi font. Pratinjau visual telah diperiksa.
- [x] Baca metadata YouTube publik melalui oEmbed: **Introduction to Cermatify**, kanal **CERMATIFY Company**, HTTP 200. URL siap dipakai: https://www.youtube.com/watch?v=jjTW8p7xo5s . Isi video penuh dan setelan monetisasi/pembatasan usia/penyematan di Studio belum diaudit.
- [x] Ambil **12 screenshot asli Android 1.0.0+7**, masing-masing 4 ponsel/tablet 7/tablet 10. Gunakan emulator terpisah dengan data awal bersih dan APK turunan AAB tervalidasi. Tampilkan beranda, pilihan layanan, informasi mentor dan masuk akun tanpa login/data pengguna. Tidak membuat akun atau mengirim pesan/transaksi produksi.
- [x] Validasi semua screenshot: ponsel dan tablet 7 1080x1920, tablet 10 1920x1080; empat tampilan berbeda per kelompok; masing-masing PNG RGB tanpa alfa dan di bawah 8 MB. Ekspor hanya menghapus kanal alfa yang seluruhnya opak, dengan nilai piksel RGB tetap identik; simpan tangkapan asli sebagai bukti di build/qr-admin-nov28/raw-native-screenshots. Periksa visual ketiga kelompok.
- [x] Buat panduan-pengisian.html dengan tombol salin dan pratinjau. Semua 14 gambar termuat, 4 tombol mempunyai target teks, batas karakter sesuai dan tidak ada overflow horizontal pada pemeriksaan desktop. Bukti build/qr-admin-nov28/listing-guide-validation.json; metadata lengkap di outputs/play-store-2026-11-30/listing-validation.json.
- [x] Arsipkan paket ke **outputs/cermatify-play-store-2026-11-30.zip**: **29 file**, **2.579.108 byte**, SHA-256 **ff8a24a0f3679c6d05cc0e44dbc38993442b6686e5200ff8471e819741cf23ae**. Pemeriksaan CRC/integritas ZIP, jumlah entri dan keberadaan file wajib lulus. Bukti build/qr-admin-nov28/listing-package.json. Emulator capture khusus sudah dihentikan setelah semua gambar tersimpan; akun/perangkat pemilik tidak diubah.
- [ ] Unggah materi ke Console, periksa Pratinjau dan simpan draf listing. Otomasi browser berhenti pada inisialisasi karena **windows sandbox failed: helper_unknown_error: setup refresh had errors**; kedua jalur CUA/sky telah dicoba dengan pemulihan terbatas. Materi lokal disiapkan lengkap agar pemilik dapat mengisi Console. Screenshot sesudah login serta aset Foldable/Desktop/XR belum dibuat; pengaturan video di YouTube Studio tetap perlu diperiksa pemilik.

## Startup web pada koneksi lambat dan preloader - 30 November 2026

Arahan pemilik: jelaskan layar kosong pada jaringan lambat, tambahkan preloader dan tangani penyebab pemuatan. Screenshot menunjukkan CanvasKit sekitar 1,2 menit, main.dart.js sekitar 48 detik dan SDK Firebase tertunda; angka berasal dari pengamatan pemilik, bukan benchmark baru.

- [x] Periksa Flutter 3.44.4/Dart 3.12.2, index.html, bootstrap SDK dan main.dart aktual. Backend memakai Firebase terpisah dari frontend Flutter. Body HTML sebelumnya kosong; runApp menunggu inisialisasi Firebase, konfigurasi web, sesi dan locale. Poppins masih memakai HTTP saat runtime.
- [x] Tambahkan preloader HTML/CSS dengan branding Cermatify, status berdasarkan fase startup, petunjuk setelah 15/45 detik, offline/online, tombol Muat ulang dan email bantuan. Tidak memakai persentase rekaan atau reload otomatis. Loader tetap ada hingga event flutter-first-frame.
- [x] Tambahkan bootstrap khusus dan inline hasil bootstrap untuk mengurangi satu permintaan jaringan; tambahkan preconnect ke origin SDK/renderer. Tangani kegagalan main script, engine dan import kritis Firebase, tanpa memperlakukan gambar opsional atau error ekstensi sebagai kegagalan aplikasi.
- [x] Hubungkan status/failure inisialisasi Dart melalui conditional JS interop; native memakai stub. Auth/session/rules tetap mengikuti alur yang ada. Source common Dart berubah untuk pelaporan startup dan font; belum membangun ulang Android pada tugas ini.
- [x] Bundel tujuh Poppins normal w300-w900 yang digunakan aplikasi, cocok byte/ukuran/SHA-256 dengan google_fonts 6.3.3; sertakan lisensi OFL dan nonaktifkan HTTP font saat runtime. Uji font lokal tanpa HTTP lulus. Bukti build/web-startup-nov30/fonts-verification.json dan font-test.log.
- [x] 12 pemeriksaan browser preloader lulus pada 2 Desember: tampil sebelum Flutter/SDK, long wait tanpa reload otomatis, offline/online, first-frame gate, kegagalan engine/script/Firebase/unduhan renderer, pengecualian error gambar/ekstensi, pemulihan observer sementara, retry mempertahankan route/query, lebar 320px/teks 200%/reduced motion/keyboard. Pratinjau desktop, error dan teks besar sudah diperiksa; padding menjaga keterbacaan teks besar. Bukti build/web-startup-nov30/preloader-checks.json dan preloader-checks-dec2.log.
- [x] Flutter analyze --no-pub bersih (285,8 detik) dan **252 tes Flutter lulus** (58 detik). Bukti build/web-startup-nov30/analyze.log dan flutter-tests.log.
- [x] Build web release 2 Desember berhasil (218,4 detik). Lima skenario pada aplikasi terkompilasi lulus: main script tertunda, main script gagal, SDK Firebase gagal, unduhan CanvasKit gagal, serta Wasm rusak. Font Poppins dimuat lokal tanpa permintaan TTF Poppins eksternal; loader hilang setelah frame sebenarnya. Fetch/compileStreaming sementara dipulihkan setelah berhasil/gagal. Bukti build/web-startup-nov30/web-build-dec2.log, built-web-checks-dec2.log dan built-web-checks.json. Simulasi memakai browser terpisah, renderer identik dari lokal dan SDK Firebase asli; bukan benchmark kecepatan jaringan produksi.
- [x] Periksa ulang sebelum publikasi pada 3 Desember 2026: GET publik cermatify.com HTTP 200 belum memuat cermatify-preloader dan memakai bootstrap eksternal; build/web lokal sudah memuat preloader. Source, konfigurasi cache dan log 12 pemeriksaan komponen/5 skenario aplikasi dicocokkan kembali. Bukti build/web-startup-dec3/production-check.json. Ini pemeriksaan artefak sebelum deployment, bukan benchmark kecepatan.
- [x] Setelah persetujuan pemilik, publikasikan paket preloader yang telah diuji ke Firebase Hosting pada **3 Desember 2026 pukul 23.01 WIB**, versi **72b9b0af64706dc3**, menggantikan d59752ed736fab54. Manifest berisi **68 file**; source/aset tidak lebih baru dari build, tujuh font cocok dan QRIS/tujuan bantuan tetap sesuai. Deployment hanya Hosting; tidak mengubah rules/Functions/billing/data produksi atau membuat AAB baru. Bukti build/web-startup-dec3/preflight.json, deployment-manifest.json dan hosting-deploy.log.
- [x] Verifikasi publikasi: **18 artefak pada cermatify.com dan cermatify.web.app** HTTP 200 dengan SHA-256 sesuai build lokal. **Lima skenario browser live lulus**: landing normal, halaman login dan pengalihan profil/admin untuk tamu, landing ponsel 390x844, script tertunda dengan petunjuk/tombol pemulihan, serta script gagal lalu Muat ulang berhasil dengan URL login tetap sama. Enam screenshot diperiksa. Satu kunjungan baru mencatat FCP 496 ms/frame pertama 2.766 ms tanpa request Poppins TTF eksternal atau request gagal; ini pengamatan tunggal, bukan perbandingan kecepatan sebelum/sesudah. Tidak memakai akun atau menguji transaksi nyata. Bukti hosting-verification.json dan live-browser-checks.json pada build/web-startup-dec3; metadata versi sebelumnya tersimpan di hosting-before.json.
- [ ] Lanjutkan optimasi waktu muat berdasarkan pengukuran kunjungan pertama/ulang pada jaringan yang sama: ukuran aset, strategi cache dan urutan inisialisasi layanan. Belum ada hasil benchmark sebelum/sesudah produksi; preloader memberi umpan balik tanpa mengurangi ukuran engine Flutter.

## Dua laporan akhir Cermatify - 2 Desember 2026

Arahan pemilik: lanjutkan pekerjaan startup yang tertinggal, lalu susun laporan akhir dalam Word dari panduan P2MW 2026 dan proposal KMP UNRI Cermatify. Pemilik memilih **dua versi** serta meminta data aktual yang belum tersedia ditandai untuk dilengkapi.

- [x] Baca panduan 66 halaman, proposal PDF 57 halaman dan proposal Word terbaru. Format institusi mengikuti Lampiran 13; versi kelompok mengadaptasinya untuk satu usaha. Penomoran BAB IV pada versi institusi mengikuti sumber yang langsung melompat dari BAB II.
- [x] Susun narasi tim, tiga layanan, pasar, inovasi, pemasaran, sumber daya, keuangan, roadmap 2027–2029, penutup dan lampiran. Identitas tim/dosen mengikuti proposal. RAB **Rp9.806.800**, harga dan proyeksi diberi label rencana; pendanaan, omzet, laba dan pelanggan tidak direka. Ulasan fiktif tidak digunakan sebagai bukti kepuasan.
- [x] Pisahkan hasil teknis yang terdokumentasi dari capaian usaha dan status rilis; preloader lokal, AAB +7, serta Hosting sebelumnya tidak disamakan dengan pembayaran aktif atau penerimaan Google Play. Bukti teknis sampai 2 Desember harus dicocokkan dengan periode resmi program.
- [x] Tambahkan penanda [DIISI TIM], [DIISI PENGELOLA] dan [isi], formulir realisasi, daftar bukti dan catatan pelengkapan. Versi institusi tidak menganggap Cermatify sudah menerima dana atau mewakili seluruh kelompok Universitas Riau.
- [x] Selesaikan kedua DOCX di outputs/laporan-akhir-cermatify-2026: versi kelompok **20 halaman** dan versi institusi **21 halaman**. Seluruh 41 halaman hasil render Microsoft Word diperiksa; tidak ada halaman kosong atau tabel terpotong. Daftar isi bernomor sudah diperbarui, tabel realisasi dapat diedit, serta ruang tanda tangan disediakan. Pemeriksaan footnote native lulus (21 dan 22 catatan). PDF/PNG pratinjau disimpan internal di build/report-final-dec2; catatan pelengkapan disertakan bersama DOCX. Data aktual dan pengesahan tetap menunggu pemilik/pengelola.
- [ ] Tim/pengelola melengkapi data aktual, dokumen pendanaan, bukti transaksi/kuitansi, profil institusi/kelompok lain dan pengesahan sebelum pengajuan.

### Revisi berdasarkan laporan kemajuan - 2 Desember 2026

- [x] Baca laporan kemajuan KMP UNRI Cermatify (33 halaman PDF), termasuk grafik survei, NIB, pembinaan, kemitraan, arus kas, rekap Termin 1 dan gambar bukti pembayaran. Lembar pengesahan sumber bertanggal 28 Oktober 2026; omzet Rp0 merujuk narasi sampai 24 Oktober.
- [x] Cocokkan data baru: survei 46 responden (65,2% karya ilmiah/publikasi), dashboard 58 akun, 11 jejaring mentor, NIB 2308260032352 terbit 23 Agustus 2026, surat mitra Hendimen 25 Juli 2026, enam kegiatan pembinaan serta Insights 11.408 views/2.291 viewers/481 interaksi. Akun, tayangan dan jejaring tidak disamakan dengan pelanggan berbayar/mentor aktif.
- [x] Hitung ulang delapan pos Termin 1: Rp4.970.071 dari dana KMP tercatat Rp7.200.000; saldo hitung Rp2.229.929 dan serapan 69,03%. Pertahankan RAB Rp9.806.800 sebagai rencana. Angka bukan saldo bank akhir program atau konfirmasi dana P2MW keseluruhan.
- [x] Tandai rekonsiliasi: domain Rp274.032 vs bukti Rp247.032; ATK Rp60.500 vs nota Rp60.000; top-up Rp150.000 belum otomatis biaya; iklan 28 Oktober melewati cutoff narasi 24 Oktober; identitas layanan/proyek infrastruktur, persentase dan klasifikasi belanja perlu dicocokkan. Tidak mengoreksi rekap sepihak atau menyalin data kartu/rekening ke laporan.
- [x] Selesaikan dua DOCX revisi di outputs/laporan-akhir-cermatify-2026-revisi-kemajuan: versi kelompok **25 halaman** dan versi institusi **26 halaman**. Daftar isi/nomor halaman diperbarui melalui Microsoft Word; seluruh **51 halaman** diperiksa dan pemeriksaan footnote native lulus (**30 dan 31 catatan**). Validasi angka, penanda data belum lengkap, struktur DOCX dan hash versi sebelumnya lulus; kedua laporan lama tetap utuh. Bukti pemeriksaan internal tersimpan di build/report-revision-dec2/final-validation.json. Tidak deploy atau build aplikasi pada revisi dokumen ini.
- [ ] Tim/pengelola menuntaskan catatan rekonsiliasi pada Lampiran 3 serta data akhir, periode resmi, pembukuan/saldo, profil institusi dan pengesahan yang masih bertanda sebelum pengajuan.

## Audit konteks sebelum sesi dan hasil mentoring - 3 Desember 2026

- [x] Periksa ulang formulir order web, pilihan paket Android, penyimpanan orders/rules, riwayat order, dashboard mentor dan chat setelah diskusi pemilik. Kode memuat pemilihan mentor/layanan, order/status dan chat teks per order. Formulir konteks (nama lomba, tenggat, tahap draft, pertanyaan utama), unggah draft PDF/DOCX, target sesi yang disepakati, catatan hasil/daftar prioritas revisi dan kesinambungan progres lintas order belum tersedia sebagai fitur khusus. Upload pada formulir order saat ini untuk bukti pembayaran. Judul Ringkasan pendampingan pada dashboard berisi metrik order/percakapan/saldo/layanan, bukan ringkasan hasil sesi. Temuan berasal dari pemeriksaan kode; tidak melakukan transaksi akun nyata, implementasi fitur atau deployment baru pada audit ini.

### Implementasi pilot setelah audit

Atas arahan berikutnya, MVP Review Proposal Lomba 30 menit dikerjakan pada branch codex/pilot-review-proposal-lomba, default OFF dan hanya untuk emulator demo. Booking/brief, slot atomik, agenda/Meet, hasil/revisi, feedback privat dan operasi manual admin sudah diimplementasikan serta diuji lokal. Checklist, file, hasil tes dan batas integrasi berada di [TODO.md](TODO.md) serta [panduan pilot](docs/MENTORING_PILOT.md). Ini tidak mengaktifkan fitur tersebut di cermatify.com, tidak mengubah rilis Play Store dan tidak menandai lima sesi nyata telah selesai. Tidak ada deploy/push/publish pada pekerjaan pilot.

### 4 Desember — Identitas chat order dan lampiran privat

Lanjutan OAuth Drive: helper dan panduan tersedia di [scripts/drive-owner/README.md](scripts/drive-owner/README.md), akun watashinolepdesu@gmail.com. Tujuh tes helper/enkripsi lulus. Client OAuth tersedia, pemilik menyelesaikan consent, callback TERHUBUNG dan status API nyata TERVERIFIKASI. Vault terenkripsi di luar repo/web root. Backend upload 50 MB, penghapusan otomatis dan deployment belum diaktifkan dari persiapan ini.

- [x] Nama mentor pada riwayat berasal dari publicProfiles; judul dan peserta chat divalidasi terhadap mentor/user pada order. URL mempertahankan orderId ketika refresh. Pesan/order produksi tidak dipindahkan.
- [x] Lampiran privat PDF/DOCX/JPG/PNG/TXT maksimal 700 KB sesuai pilihan pemilik untuk tetap Spark. Metadata dan bytes terpisah; kiriman atomik, unduhan berautentikasi, tanpa URL publik.
- [x] Verifikasi final: 271 tes Flutter, 40 tes rules, tujuh skenario browser lokal, analyzer bersih, build debug web dan kompilasi Android debug berhasil. Dialog file perangkat fisik/iOS belum diuji. Tidak deploy/push/publish atau membuat AAB rilis.

Rincian, inventaris file dan batas aktivasi ada di [TODO.md](TODO.md) serta [panduan chat dan lampiran](docs/CHAT_ORDER_ATTACHMENTS.md). Pratinjau emulator memakai http://localhost:51831 agar pemulihan sesi Auth emulator bekerja pada refresh.

### 4 Desember — Lampiran Drive privat 50 MB dan retensi 48 jam

- [x] Keputusan pemilik: reset setelah persetujuan perpanjangan/order untuk mahasiswa, mentor dan ID cabang sama; tidak memulihkan file kedaluwarsa. Belum ada server selain Hosting: siapkan/uji lokal dahulu, tetap Spark tanpa billing/deploy/build rilis.
- [x] Backend `functions/drive/`: upload resumable melalui server dengan staging privat, unduh berautentikasi, registry server-only, expiry tepat 48 jam, worker per menit/lease/retry/restart dan kapasitas reservasi atomik. Secret, ID Drive dan URL sesi tidak masuk klien atau log publik. File yang gagal unggah tetap terlacak sampai grace cleanup.
- [x] Chat menampilkan batas, progres, tenggat WIB dan status Kedaluwarsa; mahasiswa meminta perpanjangan penyimpanan dan admin meninjau lewat halaman Order. Timestamp persetujuan pertama memicu reset order yang cocok; status pending/order lain/duplikat tidak mereset. Flag default OFF; entry `lib/main_attachments.dart` hanya proyek demo. Lampiran Blob lama tetap tersedia.
- [x] Final: 278 Flutter, 43 rules, 11 backend retensi, 4 adapter Drive, 20 unit lama dan 17 transaksi/profil lama lulus; analyzer bersih. Sembilan skenario browser termasuk persetujuan order dari UI dan reset oleh worker nyata lulus. PDF sintetis 50 MiB benar-benar diunggah/diunduh checksum cocok/dihapus permanen dari Drive; waktu 48 jam diuji memakai clock simulasi.
- [x] Sembilan hash konfigurasi rilis cocok baseline, workflow tetap utuh, secret OAuth pemilik tidak terdapat di build debug klien. Build debug terpisah berhasil; tidak ada deploy/push/publish atau APK/AAB baru.
- [ ] Aktivasi publik menunggu server 24 jam/HTTPS/secret store dan uji host; penghapusan produksi belum aktif. Status publishing consent OAuth belum diverifikasi; refresh token External Testing dapat kedaluwarsa tujuh hari.

Progres/inventaris/bukti lengkap: [TODO.md](TODO.md). Cara menjalankan, akun demo dan batas operasi: [panduan lampiran sementara](scripts/drive-attachments/README.md). Pratinjau lokal http://localhost:51834, backend loopback 51833; jangan upload build demo ini ke Hosting.

- [x] Pemeriksaan lanjutan setelah pertanyaan pemilik: bundle `https://cermatify.com/main.dart.js` merespons HTTP 200 dan masih memuat teks `Fitur lampiran akan segera hadir`. Teks yang sama masih ada di artefak lama `build/web/main.dart.js`, tetapi tidak ada pada source chat terbaru atau build pratinjau `build/drive-attachments/web/main.dart.js`. Server pratinjau 51834 dan backend 51833 masih mendengarkan saat diperiksa. Penyebab pesan pada versi publik adalah build lama yang belum diperbarui; koneksi OAuth Drive tidak otomatis menerbitkan kode/backend. Tidak deploy atau mengubah flag produksi pada pemeriksaan ini.

### Regresi pengujian DOCX — sesi localhost:63951

- [x] Temukan perbedaan mode: sesi Flutter/VS Code biasa tidak membawa entry/flag Drive. `lib/main.dart` masih menggunakan Firebase produksi `cermatify`; localhost hanya alamat frontend. GET Rules API produksi (read-only) mengonfirmasi izin subkoleksi file dan metadata pesan lampiran belum diterbitkan, sehingga kiriman Blob pada jalur biasa ditolak. Tidak membuka isi DOCX atau membaca data akun/order pengguna untuk diagnosis.
- [x] Tambahkan profil F5 **Cermatify — Lampiran Drive lokal (50 MB, 48 jam)** pada `.vscode/launch.json`: entry `lib/main_attachments.dart`, flag khusus, Chrome pada localhost:51835. Pertahankan profil Cloudinary lama; backend lokal menerima origin tepat 51834/51835. Tidak menerima port bebas atau token Firebase produksi.
- [x] Perjelas error chat berdasarkan jenis kegagalan (izin, jaringan, login, order/room), tetap mempertahankan draft dan tanpa payload sensitif. Sebanyak 21 tes Flutter terkait dan 11 backend termasuk CORS lulus; analyzer bersih; build debug lokal berhasil.
- [x] DOCX Office ZIP sintetis 32 KiB dipilih melalui UI, diunggah ke Drive privat, diunduh mahasiswa dan mentor dengan seluruh bytes cocok, lalu benar-benar dihapus permanen. Lima pemeriksaan lulus, fixture terpisah dari dokumen asli pengguna; bukti `build/drive-attachments/docx-failure/`. Sembilan hash konfigurasi rilis, workflow, dan pemeriksaan secret tetap lulus. Tidak deploy, membuat AAB, mengubah rules/data produksi, atau menghentikan sesi debug pengguna.

Cara mencoba: pilih profil F5 khusus di atas atau gunakan localhost:51834 dengan akun/order demo. Akun produksi dan URL order dari sesi 63951 tidak dipindahkan ke database emulator. Rincian di [panduan lampiran sementara](scripts/drive-attachments/README.md).
