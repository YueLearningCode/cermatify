# Lampiran privat 50 MB, retensi 48 jam — pratinjau lokal

Implementasi 4 Desember 2026. Pemilik memilih **uji lokal dahulu**: belum ada server selain Firebase Hosting, tetap Spark, tanpa biaya/deploy/build rilis. Firebase Hosting tidak menjalankan proses Node atau penghapus ini. Fitur default OFF; build biasa masih memakai lampiran privat Firestore 700 KB yang sudah ada.

## Perilaku

- Chat order yang telah disetujui menerima PDF/DOCX/JPG/PNG/TXT maksimal **52.428.800 byte (50 MiB, label aplikasi 50 MB)**. Satu file per pesan, teks maksimal 4.000 karakter. File lama tidak dipindah atau dihapus oleh migrasi.
- File hanya berada di folder privat yang dibuat aplikasi dalam Drive pemilik. Tidak membuat izin sharing. Token, ID file Drive, URL sesi resumable dan secret tidak pernah masuk Flutter, pesan, atau respons API. Backend memeriksa Auth, kebijakan akun 18+, peserta order, verifikasi mentor dan blokir sebelum unggah; unduh hanya peserta aktif/admin berwenang.
- Masa simpan mulai setelah unggah berhasil: `uploadedAt + 48 jam`. Akses unduh ditutup tepat expiry. Penghapus memeriksa setiap menit; penghapusan fisik dapat terlambat ketika server/Drive/OAuth offline, tetapi akses aplikasi tetap ditolak. Setelah hidup kembali, job melanjutkan dari registry Firestore dan menghapus permanen (bukan sekadar Trash). Tidak menjanjikan seluruh bytes hilang tepat detik ke-48 jam ketika server mati.
- Order baru harus mempunyai mahasiswa, mentor, dan **ID layanan/cabang** sama serta sudah dikonfirmasi. Timestamp `orders.approvedAt` berasal dari server saat persetujuan pertama, bukan waktu restart atau perubahan status selesai. `pending`, order lain, duplikat, refund/rejected dan permintaan perpanjangan belum disetujui tidak mereset.
- Reset menjadi `waktu persetujuan + 48 jam` untuk file yang masih aktif saat persetujuan. Event offline diproses berurutan. Jeda yang melewati expiry tidak dapat dijembatani order terlambat; file `deleting/deleted` tidak dipulihkan. File yang diunggah setelah event tidak ikut diperpanjang oleh event lama.
- Mahasiswa meminta **perpanjangan penyimpanan** di chat, lalu admin meninjau melalui **Order → Perpanjangan lampiran**. Ini tidak menambah durasi sesi, membuat tagihan, atau mengubah saldo. Perpanjangan layanan berbayar tetap mengikuti keputusan/order yang sudah tersedia; tidak membuat paket atau alur pembayaran baru.
- Pesan dan metadata kecil tetap menjadi riwayat berlabel Kedaluwarsa; bytes Drive dan ID unduh dibuang setelah sukses terhapus. Timer 48 jam ini khusus file Drive baru, bukan klaim penghapusan semua teks chat atau file Firestore lama. Batas operasional awal: total reservasi/file aktif 500 MiB dan 100 file per mahasiswa, dua unggahan HTTP bersamaan per pengirim, serta pembatasan frekuensi request.

## Menjalankan

Prasyarat: Node (target dependency 22; pengujian mesin ini 24.22.1), Flutter, Java untuk emulator, `functions/node_modules` dan vault OAuth pemilik yang sudah terhubung. Panduan OAuth: [../drive-owner/README.md](../drive-owner/README.md). Secret tetap di `%LOCALAPPDATA%\Cermatify\Drive\owner.dpapi`, staging privat di subfolder `temporary`. Vault DPAPI hanya dapat dibuka akun Windows pembuatnya, bukan kredensial portabel VPS.

Dari root proyek, terminal pertama (hanya jika emulator belum berjalan):

```powershell
node pilot/prepare.cjs
npx.cmd --yes firebase-tools@15.28.1 emulators:start --config firebase.pilot.json --project demo-cermatify-pilot --only auth,firestore,functions
```

Terminal kedua, seed **hanya akun sintetis** lalu jalankan backend:

```powershell
$env:GCLOUD_PROJECT='demo-cermatify-pilot'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
node scripts/drive-attachments/seed.mjs
node functions/drive/server.js --local
```

Terminal ketiga, build debug terpisah dan sajikan:

```powershell
flutter build web --debug --target lib/main_attachments.dart --dart-define=CERMATIFY_TEMPORARY_ATTACHMENTS=true --dart-define=CERMATIFY_SERVICE_REVIEWS=true --output build/drive-attachments/web
node scripts/drive-attachments/serve.cjs
```

Buka **http://localhost:51834** (gunakan hostname `localhost` untuk pemulihan Auth emulator). Backend 51833 hanya loopback dan menerima origin tersebut. Jangan upload folder debug ini ke Hosting. Entry mentoring pilot tidak diaktifkan oleh entry lampiran.

### Menjalankan dari VS Code / F5

Pilih **Run and Debug → Cermatify — Lampiran Drive lokal (50 MB, 48 jam)** dari `.vscode/launch.json`, kemudian F5. Konfigurasi ini memakai `lib/main_attachments.dart`, flag `CERMATIFY_TEMPORARY_ATTACHMENTS=true`, dan alamat tetap **http://localhost:51835**; pastikan emulator dan backend 51833 sudah berjalan seperti instruksi di atas. Backend hanya menerima dua origin lokal yang ditentukan (51834 untuk pratinjau statis, 51835 untuk debugger), tanpa wildcard.

Profil yang sama sekarang juga mengaktifkan `CERMATIFY_SERVICE_REVIEWS=true`. Ulasan menggunakan Firestore emulator secara langsung; lihat [panduan ulasan](../service-reviews/README.md). Tanpa flag tersebut, fitur ulasan baru tetap nonaktif. Mulai ulang debug setelah perubahan profil.

Konfigurasi **Cermatify (Cloudinary)** tetap menggunakan `lib/main.dart` dan Firebase produksi `cermatify`. Alamat frontend `localhost` dari konfigurasi tersebut **tidak** berarti backend ikut menggunakan emulator atau jalur Drive. Uji yang menghasilkan error di port 63951 memakai jalur ini. Pemeriksaan read-only rules produksi menemukan izin subkoleksi lampiran belum dipublikasikan, sehingga pengiriman Blob 700 KB ditolak. Mengganti port saja tidak mengaktifkan Drive; gunakan entrypoint/flag yang benar. Rules produksi tidak diubah untuk mengatasi perbedaan mode pengujian ini.

Login `tempstudent@pilot.test`, `tempmentor@pilot.test`, atau `tempadmin@pilot.test`; sandi fixture `PilotLocal123!`. Chat mahasiswa: `/#/chat/temp-mentor?orderId=temp-order`, mentor: `/#/chat/temp-student?orderId=temp-order`; admin: `/#/admin/orders`. Akun `tempother@pilot.test` adalah nonpeserta. Ini bukan akun produksi atau akun reviewer Play.

Untuk menjalankan ulang seed setelah uji browser, bersihkan hanya file sintetis milik fixture terlebih dahulu (menggunakan Drive nyata, tidak menyentuh file lain):

```powershell
$env:GCLOUD_PROJECT='demo-cermatify-pilot'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
node scripts/drive-attachments/cleanup-fixtures.mjs --synthetic-only
node scripts/drive-attachments/seed.mjs
```

## Kontrak/struktur

| Lokasi | Peran |
| --- | --- |
| `functions/drive/policy.js` | Batas, validator streaming, kecocokan kelompok order |
| `drive-store.js` | OAuth server, folder privat, resumable upload, checksum, penghapusan bertag |
| `service.js` | Transaksi registry, kapasitas, peserta, pesan atomik, expiry, reset/perpanjangan dan lease penghapusan |
| `http.js`, `server.js`, `worker.js` | HTTP lokal berautentikasi/CORS, staging sementara, job 60 detik, pemulihan restart |
| `local-origins.js`, `.vscode/launch.json` | Origin lokal tetap dan profil F5 khusus; konfigurasi Cloudinary/main biasa tetap tersedia |
| `driveAttachments/{id}` | Registry server-only; locator Drive tidak dapat dibaca klien/admin browser |
| `driveAttachmentUsage`, `driveAttachmentGroups`, `driveAttachmentExtensions`, `driveAttachmentWorker` | Registry operasional server-only; seluruh baca/tulis langsung ditolak oleh default-deny rules |
| `chatRooms/{room}/messages/{id}.attachment` | Metadata aman, `storage: drive`, expiry dan status; tanpa bytes atau tautan |
| `chatRooms/{room}/attachments/{id}` | Metadata aman server-created; file lama masih dapat mempunyai Blob 700 KB |
| `lib/main_attachments.dart`, `temporary_attachment_config.dart` | Pintu masuk demo, flag default OFF dan guard proyek/host lokal |
| `temporary_attachment_api.dart`, chat controller/view | Pemilihan, upload berautentikasi/progres/retry, unduh, tenggat, permintaan |
| `chat_send_failure.dart` | Pesan aman sesuai kegagalan izin, jaringan, autentikasi atau percakapan; payload SDK tidak ditampilkan |
| `attachment_extensions_dialog.dart`, admin order view | Keputusan perpanjangan penyimpanan admin |

Endpoint `/v1/rooms/{room}/uploads` (POST JSON), `/uploads/{id}` (PUT binary dengan Content-Length), `/files` (GET metadata), `/files/{id}` (GET authenticated download), `/extensions` (POST request). Admin: `/v1/extensions` GET, `/v1/extensions/{id}` POST `{approve:boolean}`. Semua memakai Firebase ID token, tanpa cookie/secret Drive dari klien. `requestId` membuat retry unggah idempoten. Endpoint tidak menerima expiry/order approval dari mahasiswa. MIME/signature diperiksa, **bukan pemindai malware**; semua file diunduh sebagai attachment/no-store/nosniff, tidak dirender HTML oleh backend.

## Validasi dan batas aktivasi

Catatan hasil aktual dan lokasi bukti: [../../TODO.md](../../TODO.md). Tes backend memakai proyek emulator `demo-cermatify-drive-tests`; rules memakai `demo-cermatify-drive-rules`. Uji Drive nyata memerlukan flag `--real-drive` dan proyek demo `demo-cermatify-drive-live`, memakai file sintetis 50 MiB lalu benar-benar menghapusnya. Pengujian expiry memakai jam simulasi, bukan menunggu dua hari. Unggahan gagal/tidak selesai ditutup untuk akses dan diberi masa pembersihan hingga 30 menit, agar respons Drive yang terlambat tidak meninggalkan file tanpa registry; file staging lokal dibersihkan di akhir request dan setelah restart.

Pengulangan tes (emulator 8080 sudah aktif):

```powershell
$env:GCLOUD_PROJECT='demo-cermatify-drive-tests'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
node --test functions/drive/test/attachments.integration.js
node --test functions/drive/test/drive-store.test.js
flutter test
flutter analyze
```

Tes rules: dari `firebase-tests`, `node --test temporary-attachments.rules.test.js chat-attachments.rules.test.js firestore.rules.test.js`. Tes browser sintetis: set variabel demo seperti seed dan `CERMATIFY_PLAYWRIGHT_MODULE` ke modul Playwright terpasang, kemudian `node scripts/drive-attachments/browser-smoke.cjs` setelah seed/backend/preview berjalan. Skrip tersebut memakai Drive nyata untuk PDF sintetis 1 MiB, memanipulasi waktu hanya record fixture lokal dan memeriksa penghapus; bersihkan fixture setelah pengujian. Pemeriksaan konfigurasi/token klien: `node scripts/drive-attachments/verify.mjs`, hasil hanya boolean/hash, tidak mencetak secret.

Regresi DOCX: dengan env demo/Auth/Firestore dan Playwright yang sama, jalankan `node scripts/drive-attachments/docx-smoke.mjs --real-drive`. Membutuhkan Python 3 untuk membuat Office ZIP sintetis 32 KiB. Akun `docxstudent@pilot.test`/`docxmentor@pilot.test` dan order fixture terpisah dipakai untuk pemilihan file di Flutter web, upload, unduh/bytes cocok dua pihak, serta cleanup hanya file sintetis yang baru dibuat. Tidak membaca dokumen atau sandi pengguna, menulis database produksi, atau mengubah rules produksi.

Belum aktif di `cermatify.com` atau AAB. Sebelum aktivasi publik masih diperlukan server 24 jam + HTTPS + kredensial Firebase Admin/secret store server + pengelolaan OAuth, pemantauan kegagalan penghapusan/kapasitas, dan uji integrasi di host tujuan. OAuth berstatus External Testing dapat mempunyai refresh token tujuh hari; status publishing consent proyek ini belum diverifikasi. Jika izin dicabut atau folder di-share manual, akses gagal tertutup dan admin harus memperbaikinya. Drive tetap mempunyai kuota kapasitas/API; masa simpan tidak membuat kapasitas gratis tak terbatas. Jangan mengaktifkan billing atau menyalin vault/token ke web root.

Dokumentasi primer: [Drive resumable upload](https://developers.google.com/workspace/drive/api/guides/manage-uploads), [files.delete](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/delete), [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions).
