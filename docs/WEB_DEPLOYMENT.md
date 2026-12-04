# Deployment Flutter Web Cermatify

## Deployment live terbaru - 3 Desember 2026

Pemilik menyetujui publikasi preloader. Paket web release yang sudah diuji pada 2 Desember diterbitkan ke **https://cermatify.com** dan **https://cermatify.web.app** pada **3 Desember 2026 pukul 23.01 WIB**, versi Hosting **72b9b0af64706dc3**, menggantikan **d59752ed736fab54**. Sebanyak **68 file** masuk manifest deployment. Preflight memastikan source aplikasi/aset tidak lebih baru dari build yang diuji, tujuh font Poppins cocok dengan hash sumber, serta QRIS dan tujuan bantuan yang disetujui tetap ada.

Rilis memuat preloader HTML sebelum Flutter siap, pesan pemuatan lama, informasi koneksi dan tombol Muat ulang, penanganan kegagalan startup, bootstrap inline, serta font Poppins lokal. Preloader dilepas setelah frame Flutter pertama tampil.

Verifikasi setelah deployment: **18 artefak publik di dua domain** menghasilkan HTTP 200 dan SHA-256 identik dengan build lokal, termasuk HTML, JavaScript utama, versi, QRIS, halaman privasi/hapus akun dan font. **Lima skenario browser pada situs live lulus**: landing normal, halaman login beserta pengalihan tamu dari profil/admin, landing ponsel 390x844, main script ditunda hingga pesan pemuatan lama muncul, serta kegagalan main script dan pemulihan melalui Muat ulang dengan URL login tetap sama. Enam screenshot diperiksa. Pengujian memakai browser terpisah tanpa akun atau perubahan database; ini tidak menggantikan penerimaan login akun/transaksi nyata.

Satu kunjungan baru pada browser pengujian mencatat first contentful paint sekitar **496 ms** dan frame Flutter pertama sekitar **2.766 ms**, tanpa request Poppins TTF eksternal atau request gagal. Ini pengamatan satu kunjungan pada jaringan pengujian, **bukan benchmark sebelum/sesudah**, bukan ukuran kecepatan pada semua jaringan, dan bukan bukti seluruh optimasi waktu muat telah selesai.

Deployment hanya mencakup **Hosting**. Rules, Functions, billing, data produksi dan AAB Android tidak diubah. Metadata rilis sebelumnya disimpan untuk rujukan rollback Hosting tanpa memulihkan rules lama. Bukti: `build/web-startup-dec3/hosting-before.json`, `deployment-manifest.json`, `preflight.json`, `hosting-deploy.log`, `hosting-verification.json`, `live-browser-checks.json` dan screenshot terkait. Progres dicatat di `TODO_WEB.md`.

## Perubahan startup lokal - diverifikasi 2 Desember 2026

Preloader HTML, penanganan kegagalan startup dan font Poppins lokal disiapkan setelah deployment 30 November. Build release 2 Desember berhasil; 12 pemeriksaan komponen dan 5 skenario browser aplikasi terkompilasi lulus, termasuk SDK/renderer gagal serta Wasm rusak. Lihat `WEB_STARTUP.md` dan bagian startup pada `TODO_WEB.md` untuk bukti. Pada saat verifikasi 2 Desember perubahan masih lokal; paket tersebut kemudian dipublikasikan pada 3 Desember sebagaimana dicatat di atas. AAB Android +7 yang sudah diserahkan tidak dibangun ulang pada tugas startup ini.

## Deployment sebelumnya - 30 November 2026

Flutter Web **1.0.0+7** sudah terbit di **https://cermatify.com** dan **https://cermatify.web.app**. Deployment Hosting berhasil pada 09.44 WIB dengan 59 file dan versi **d59752ed736fab54**, menggantikan **e5a66bc5157be477**.

Build memuat QRIS terbaru merchant CERMATIFY, NMID **ID1026635396645**, dan tujuan Chat admin ke akun bantuan **Admin Cermatify** yang disetujui pemilik. QR lama sudah dihapus dari paket web. Pemeriksaan 12 artefak publik pada dua domain membuktikan halaman utama, main.dart.js, version.json, gambar QR, privacy policy dan halaman hapus akun HTTP 200 dengan hash SHA-256 identik terhadap build lokal; build_number adalah 7.

Perubahan ini mendapat persetujuan pemilik sebelum build/deploy. Deployment memakai `--only hosting`; konfigurasi rules, backend pembayaran dan billing mengikuti status sebelumnya. Pemeriksaan artefak publik tidak menggantikan pengujian chat atau pembayaran nyata. Analyzer bersih dan 251 tes Flutter lulus pada perubahan QR/chat. Bukti tersimpan di `build/qr-admin-nov28/web-build-nov30.log`, `hosting-deploy-nov30.log` dan `hosting-verification.json`. Progres dicatat pada `TODO_WEB.md`.

## Deployment sebelumnya - 8 November 2026

Build release utama terbaru sudah diterbitkan ke **https://cermatify.com** dan **https://cermatify.web.app**, versi Hosting **e5a66bc5157be477**. Verifikasi 8 November 2026 sekitar 10.14 WIB: halaman utama, main.dart.js, privacy policy dan halaman hapus akun di kedua domain HTTP 200 dan SHA-256 sesuai artefak lokal. Channel sementara nov8-review digunakan sebelum cutover dan berlaku 1 hari.

Pemilik menyetujui migrasi profil minimum, pengamanan rules dan publikasi melalui chat. Sebanyak **60 publicProfiles dibuat**, dengan hasil dry-run ulang **60 unchanged, 0 created/changed/missing**. Jumlah akhir users 60/publicProfiles 60/kategori 4. Operator migrasi memakai select/field mask di memori, mencetak hitungan saja, dan tidak menulis users/akun Auth/saldo/order atau mengekspor payload akun. Rencana awal snapshot profil ditolak auto-review lalu diganti dengan agregat dan metadata rules.

Rules aman sudah diterapkan melalui deploy **firestore:rules**; source produksi cocok dengan lokal. Query agregat tanpa autentikasi ke users/publicProfiles menghasilkan **403**, sedangkan kategori tetap **200 (4 dokumen)**. Rules menolak perubahan saldo/withdraw langsung dari browser; backend pembayaran belum diaktifkan. Deployment tidak mencakup Functions, billing atau App Check enforcement. Pengujian akun/login/transaksi nyata setelah cutover masih harus dilakukan; hasil HTTP/hash/rules tidak menggantikannya. Bukti ada di build/hosting-nov8/live-verification.json dan log terkait; detail keputusan/progres ada di TODO_WEB.md.

Privacy policy: https://cermatify.com/legal/privacy.html . Halaman hapus akun: https://cermatify.com/legal/delete-account.html .

Validasi operator: 20 unit test, 29 rules test dan 18 integration test lulus. Kode Flutter tetap menggunakan hasil 240 tes lulus dan build release terbaru yang diverifikasi pada pratinjau sebelum dipublikasikan.

Versi Hosting sebelumnya a6a8304593f4a2c9 disimpan sebagai metadata audit. Jangan memulihkan rules lama yang membuka semua akses. Client lama dapat meminta data private milik pengguna lain yang sengaja ditolak rules baru; rollback Hosting harus ditinjau bersama kompatibilitas client/rules.

## Firebase Hosting — penyiapan 25 Oktober 2026

Deployment awal berhasil: **https://cermatify.web.app** (alternatif:
https://cermatify.firebaseapp.com). Versi Hosting `a6a8304593f4a2c9` diterbitkan
pada 25 Oktober 2026 sekitar 15.42 WIB. Pemeriksaan HTTPS, kecocokan artefak,
landing dan guard tamu selesai; penerimaan akun nyata/transaksi tetap terpisah.

Hosting disiapkan untuk proyek `cermatify` melalui `.firebaserc` dan bagian
`hosting` di `firebase.json`. Direktori publik adalah `build/web`; routing
fallback menuju `index.html`, dan file direvalidasi melalui `Cache-Control:
no-cache`. Konfigurasi Flutter/Firestore yang sudah ada dipertahankan.

Gunakan Node.js dan Firebase CLI melalui perintah berikut dari root proyek:

```powershell
npx --yes firebase-tools@15.28.1 login
flutter build web --release --no-pub --base-href / --dart-define=CLOUDINARY_CLOUD_NAME=rgovyuw1 --dart-define=CLOUDINARY_UPLOAD_PRESET=flutter_upload
npx --yes firebase-tools@15.28.1 deploy --only hosting --project cermatify
```

Base href `/` digunakan untuk alamat Firebase bawaan dan domain root
`cermatify.com`. Perintah deploy hanya menerbitkan Hosting; Firestore Rules dan
layanan lain memerlukan deployment tersendiri bila sudah ditinjau dan siap.

Apabila site key reCAPTCHA sudah tersedia, tambahkan
`--dart-define=FIREBASE_RECAPTCHA_SITE_KEY=<site-key-publik>` pada build. Saat
penyiapan ini site key belum tersedia di environment lokal, sehingga build
mengikuti pengecualian sementara tanpa App Check yang dicatat di `TODO_WEB.md`.
Konfigurasi enforcement tidak diubah oleh deployment Hosting.

Domain `cermatify.com` belum disambungkan pada langkah ini. Konfigurasi DNS,
sertifikat HTTPS domain kustom, Authorized Domains dan kesiapan App Check
dilacak tersendiri. Hasil deployment aktual serta URL dicatat di `TODO_WEB.md`.

Untuk rollback Hosting, pilih versi stabil sebelumnya pada riwayat rilis di
Firebase Console, lalu ulangi smoke test. Jika belum ada rilis sebelumnya,
belum tersedia versi lama untuk dipulihkan.

## Deploy ulang perubahan dari VS Code

1. Simpan perubahan lalu periksa tampilannya melalui Flutter lokal. Hot reload
   memperbarui aplikasi lokal; publikasi Hosting dilakukan melalui build/deploy.
2. Buka Terminal di VS Code dan pastikan direktori aktif adalah
   `E:\laragon\www\cermatify\cermatify` (folder yang memiliki `firebase.json`).
3. Build ulang hasil perubahan dengan konfigurasi root Hosting:

```powershell
& 'E:\develop\flutter\bin\flutter.bat' build web --release --base-href / --dart-define=CLOUDINARY_CLOUD_NAME=rgovyuw1 --dart-define=CLOUDINARY_UPLOAD_PRESET=flutter_upload
```

4. Setelah build berhasil, terbitkan direktori `build/web`:

```powershell
npx.cmd --yes firebase-tools@15.28.1 deploy --only hosting --project cermatify
```

5. Tunggu `Deploy complete!`, kemudian buka ulang situs. Bila tampilan lama masih
   terlihat, coba hard refresh `Ctrl+Shift+R` atau jendela incognito.

Login Firebase CLI dan inisialisasi tidak perlu diulang pada setiap perubahan;
login ulang dilakukan jika sesi kedaluwarsa/dicabut. Jika build gagal, perbaiki
error sebelum menjalankan deploy agar tidak menerbitkan build lama.

Deployment berikutnya memperbarui situs Hosting yang sama. Setelah domain
`cermatify.com` tersambung, pembaruan berlaku pada domain tersebut dan alamat
Firebase bawaan; record DNS tidak perlu dipasang ulang. Pemilik melaporkan
status domain **Minting certificate** pada 25 Oktober 2026; HTTPS/Connected
masih perlu diverifikasi.

Workflow otomatis yang tersedia saat ini menargetkan GitHub Pages. Commit/push
Git saja belum menerbitkan perubahan ke Firebase Hosting; otomatisasi Firebase
dapat disiapkan sebagai pekerjaan terpisah. Perubahan Firestore Rules/functions
pun memerlukan pengujian dan deployment tersendiri, karena perintah di atas
khusus Hosting. Ketika App Check dikonfigurasi, pertahankan site key publiknya
pada setiap build sesuai bagian penyiapan di atas.

## GitHub Pages — workflow yang sudah tersedia

Bagian berikut mendokumentasikan pipeline GitHub Pages yang masih tersedia.
Deployment manual ke Firebase tidak mengubah workflow tersebut.

## Prasyarat GitHub

1. Buka **Settings > Pages** pada repository.
2. Pada **Build and deployment**, pilih **GitHub Actions** sebagai source.
3. Tambahkan Repository Variables berikut:
   - `CLOUDINARY_UPLOAD_PRESET`: nama restricted unsigned upload preset.
   - `FIREBASE_RECAPTCHA_SITE_KEY`: site key publik reCAPTCHA v3.

Kedua nilai tersebut adalah konfigurasi publik yang masuk ke bundle browser,
bukan secret. API secret Cloudinary, private key, dan credential server tidak
boleh ditambahkan sebagai `--dart-define` aplikasi web.

## Pipeline

Pull request ke `main` menjalankan dependency install, analyzer, seluruh test,
Firestore Rules emulator test, dan build web. Pull request tidak melakukan
deployment. Push atau merge ke `main` menjalankan quality gate yang sama lalu
mengunggah `build/web` ke GitHub Pages.

Base href produksi harus tetap `/cermatify/` selama URL Pages berbentuk
`https://yuelearningcode.github.io/cermatify/`. Routing menggunakan hash URL,
sehingga refresh dan direct URL tidak membutuhkan rewrite server.

## Smoke test setelah deployment

1. Buka landing page pada private/incognito window.
2. Pastikan manifest, favicon, dan service worker tidak gagal di DevTools.
3. Buka route publik `#/login` dan `#/register`.
4. Pastikan route acak menampilkan halaman "Halaman tidak ditemukan".
5. Tanpa login, buka `#/profile` dan `#/admin-dashboard`; keduanya harus menuju login.
6. Setelah Firebase tersedia, uji customer, mentor, dan admin sesuai checklist
   penerimaan pada `TODO_WEB.md`.

## Rollback

1. Buka tab **Actions** dan pilih deployment terakhir yang diketahui stabil.
2. Pilih **Re-run all jobs** untuk menerbitkan ulang artifact dari commit stabil.
3. Jika commit terbaru harus dibatalkan, buat `git revert <commit>` pada branch
   baru, review melalui pull request, lalu merge ke `main`.
4. Jangan memakai force-push atau menghapus riwayat branch produksi.
5. Setelah rollback, ulangi smoke test dan pastikan cache/service worker mengambil
   versi stabil.

## Staging

Environment staging belum diperlukan untuk rilis awal. Tambahkan staging ketika
custom domain, backend terpisah, atau proses persetujuan manual sudah tersedia.
