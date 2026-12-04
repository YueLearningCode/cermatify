# Pilot mentoring Cermatify — Review Proposal Lomba

Arahan 3 Desember 2026: MVP khusus Cermat Competition, sesi 30 menit, tanpa deploy/push/publish atau perubahan proses rilis Play Store. Perubahan lokal pengguna dipertahankan. Catatan pekerjaan lama tetap berada di TODO_WEB.md.

## Ulasan Cermatify setelah order selesai — 4 Desember 2026

- [x] Audit: `order_history_view.dart` hanya menyediakan bukti bayar/chat, belum formulir ulasan pada order completed. `review_preview_section.dart` memuat 12 contoh fiktif yang hanya terlihat pada debug; bukan data ulasan pengguna. Feedback `functions/pilot/service.js` / `pilot_forms.dart` memang privat dan khusus booking pilot. Field rating mentor belum merupakan agregasi ulasan order. Perubahan lokal dari perbaikan DOCX dipertahankan.
- [x] Pemilik mengonfirmasi alur: ulasan Cermatify dengan izin pengguna dan moderasi admin. Implementasikan satu ulasan per order `completed` milik mahasiswa, nilai 1–5, komentar maksimal 600 karakter, edit dan penarikan izin. `service_review_models.dart` / `service_review_repository.dart` memakai lock order dan transaksi; rating mentor dan feedback pilot tidak diubah.
- [x] Tegakkan kepemilikan/status order, nilai/teks/alias, antiduplikat dan pemisahan data pada `firestore.rules` (salinan emulator `pilot/firestore.rules`). `serviceReviews` privat untuk penulis/admin, `orderReviewLocks` immutable, `publicTestimonials` hanya lima field publik dengan ID acak. Persetujuan, edit dan penarikan memakai `getAfter()` agar salinan publik tidak tertinggal. Penarikan tetap diizinkan setelah order diarsipkan.
- [x] Form mahasiswa pada `order_history_view.dart` → **Ulasan Cermatify**, antrean pada `admin_orders_view.dart` → **Ulasan Cermatify**, dan `PublicReviewSection` pada landing. Tanpa izin: privat. Dengan izin/alias: menunggu. Hanya admin dapat menyetujui kutipan asli, termasuk nilai rendah. Edit memerlukan tinjauan ulang. Landing menampilkan maksimal 12 ulasan berizin, tanpa mengisi kekosongan dengan contoh fiktif.
- [x] Isolasi fitur dengan `CERMATIFY_SERVICE_REVIEWS` default OFF + guard demo/localhost pada `service_review_config.dart` / `main_attachments.dart`. Profil F5 lampiran lokal menyertakan flag ulasan. Entry produksi `main.dart`, konfigurasi rilis/signing/versi dan workflow deploy tidak diubah. Tidak deploy, mengubah data produksi, push atau membuat AAB.
- [x] Tes rules baru 12/12 dan gabungan rules lama/chat/lampiran 55/55 lulus: akun lain, consent, batas input, duplikasi/race, revisi, moderasi dan penarikan atomik. Seluruh Flutter 290/290 lulus dengan flag default OFF; analyzer bersih. Setelah merapikan teks aksesibilitas ulasan asli, tes form/kartu/marquee diulang: 11/11 lulus. Bukti di `build/service-reviews/`.
- [x] Tujuh skenario browser lokal final lulus: form order selesai menyimpan privat, pengunjung tidak mendapat ulasan privat, opt-in menjadi pending, admin menyetujui rating 1 tanpa membocorkan field privat, landing desktop/390 px menampilkan kutipan, penulis menarik publikasi, dan REST akun lain ditolak 403. Screenshot form/admin/landing diperiksa, termasuk kartu lengkap pada ponsel. Harness disinkronkan dengan fokus editor native, kelompok semantik dan scroll canvas Flutter; hasil akhir benar-benar diulang. Build debug final terpisah berhasil (157,7 detik). Order/ulasan sintetis pengujian dibersihkan, fixture manual tetap tersedia.
- [x] Panduan [scripts/service-reviews/README.md](scripts/service-reviews/README.md) berisi cara mencoba, akun demo, koleksi/akses, batas verifikasi dan prasyarat aktivasi publik. `verify.mjs` memastikan sembilan hash file rilis cocok baseline, workflow tidak berubah dan secret OAuth tidak terdapat pada build klien. `git diff --check` dan pemeriksaan sintaks tiga script tes/seed lulus.
- [ ] Aktivasi produksi terpisah: tinjau pemberitahuan privasi/Data Safety dan penanganan penghapusan akun untuk tiga koleksi ulasan; tetapkan retensi masukan privat, lalu izinkan publikasi rules/app secara eksplisit. Fitur ulasan saat ini hanya dapat dicoba pada profil emulator lokal. Android/iOS fisik dan akun produksi belum diuji.

Berkas baru fitur: `lib/app/modules/service_reviews/{service_review_models.dart,service_review_repository.dart,service_review_form.dart,admin_review_dialog.dart,public_review_section.dart}`, `lib/app/data/services/service_review_config.dart`, `firebase-tests/service-reviews.rules.test.js`, `test/service_reviews_test.dart`, dan `scripts/service-reviews/{seed.mjs,browser-smoke.mjs,README.md}`. Integrasi lokal: riwayat/controller order, admin orders, landing/widget kartu, `main_attachments.dart`, `.vscode/launch.json` serta rules. Perubahan DOCX/Drive dari pekerjaan sebelumnya dipertahankan.

## Lampiran Drive sementara 48 jam — 4 Desember 2026

### Perbaikan uji DOCX pada sesi VS Code

- [x] Telusuri laporan gagal pada localhost:63951 tanpa membaca isi dokumen pengguna. Proses Flutter tidak membawa entry/flag lampiran; konfigurasi VS Code lama menunjuk `lib/main.dart` dan Firebase produksi. Pemeriksaan GET Rules API read-only memastikan rules aktif belum mempunyai `match /attachments/{attachmentId}` atau validasi metadata pesan lampiran; request Blob jalur biasa ditolak. Bukti boolean di `build/drive-attachments/docx-failure/rules-diagnosis.json`; tidak mengubah rules/data produksi.
- [x] Tambahkan pilihan F5 **Cermatify — Lampiran Drive lokal (50 MB, 48 jam)** pada `.vscode/launch.json`, entry khusus/flag dan port tetap 51835. Profil Cloudinary lama dipertahankan. CORS backend lokal memakai origin tepat 51834/51835, menolak origin lain seperti sesi 63951; tidak membuka CORS wildcard atau autentikasi produksi.
- [x] Bedakan pesan akses Firestore, jaringan, sesi habis dan perubahan percakapan melalui `chat_send_failure.dart`; tidak menampilkan payload SDK/file/token atau selalu mengira penyebabnya blokir. Tiga tes regresi baru dan 18 tes terkait lulus (21 total); 11 tes backend termasuk preflight kedua origin dan penolakan port lain lulus.
- [x] Build debug terpisah berhasil (132 detik), analyzer bersih, dan lima pemeriksaan DOCX sintetis 32 KiB lulus: pilih file di Flutter web, unggah ke Drive privat, unduh mahasiswa bytes tepat, unduh mentor bytes tepat dengan origin VS Code 51835 diterima, dan penghapusan permanen hanya file sintetis tersebut. `scripts/drive-attachments/docx-smoke.mjs` + generator Python dapat diulang; bukti di `build/drive-attachments/docx-failure/docx-verification.json` dan screenshot `docx-upload.png`. Dokumen asli pengguna tidak dibaca. Tidak deploy atau membuat AAB.
- [x] Verifikasi keamanan tetap lulus: sembilan hash konfigurasi/entrypoint rilis sesuai baseline, workflow tidak berubah, literal secret OAuth tidak ada di build klien. Tidak menghentikan sesi debug pengguna pada 63951, mengubah data/rules Firebase produksi, atau mengaktifkan Drive pada entrypoint biasa.

Keputusan pemilik: maksimal 50 MB, privat; reset 48 jam setelah persetujuan perpanjangan/order baru untuk mahasiswa + mentor + ID layanan/cabang yang sama. File kedaluwarsa tidak dipulihkan. Belum ada server selain Firebase Hosting: implementasi dan uji lokal dahulu, tanpa billing/deploy/build rilis.

- [x] Audit kode: `chat_attachment.dart` / `chat_controller.dart` sudah menyediakan lampiran Firestore 700 KB; jangan mengganti akses lama. `admin_orders_controller.dart` dan `functions/finance.js` mengonfirmasi order; belum ada alur perpanjangan. OAuth Drive pemilik sudah diverifikasi. Baseline konfigurasi rilis disimpan di `build/drive-attachments/protected-baseline.json`.
- [x] Backend terisolasi di `functions/drive/`: HTTP berautentikasi, staging privat berbatas ukuran, Drive resumable, ID file tersimpan sebelum unggah untuk pemulihan orphan, validasi peserta/order/blokir, tanpa public sharing atau token klien. Pembersih setiap menit dan lease transaksi; akses ditutup tepat tenggat meski penghapusan harus retry. Belum server produksi.
- [x] Reset retensi berbasis `orders.approvedAt` timestamp server (metadata persetujuan manual/Play, tanpa mengubah kalkulasi pembayaran). Mahasiswa dapat meminta perpanjangan penyimpanan, admin menyetujui/menolak. Rantai persetujuan saat offline diproses berdasarkan waktu asli; jeda melewati expiry, order berbeda, pending dan duplikat tidak mereset.
- [x] Antarmuka chat: batas/masa simpan/progres unggah/kedaluwarsa dan minta perpanjangan; antrean persetujuan admin. `TemporaryAttachmentConfig` default OFF dan entrypoint `lib/main_attachments.dart` terisolasi ke demo lokal. Jalur chat lama 700 KB tetap tersedia. Tujuh tes Flutter baru dan sebelas tes terfokus lama lulus; suite keseluruhan final 278/278 lulus.
- [x] Uji final lokal: 11/11 backend emulator + 4/4 adapter Drive, 43/43 rules (tiga baru), 278/278 Flutter, analyzer bersih, 20/20 unit backend lama dan 17/17 transaksi pembayaran/profil lama. Timestamp persetujuan Play diuji tersimpan sekali dan tidak berubah saat selesai; saldo tetap sesuai suite lama. Log di `build/drive-attachments/`.
- [x] Drive nyata: PDF sintetis 52.428.800 byte diunggah privat, mentor mengunduh dengan checksum tepat, expiry/reset memakai clock simulasi, lalu file benar-benar dihapus permanen. Tujuh pemeriksaan di `live-drive-verification.json`; tidak mengunggah proposal pengguna dan tidak menunggu 48 jam nyata.
- [x] Sembilan skenario browser final lulus (`browser-checks.json`): batas/retensi, kegagalan koneksi mempertahankan draft, PDF 1 MiB unggah/unduh dari Flutter, unduh mentor, pending extension tanpa reset, persetujuan admin, **persetujuan order baru dari UI admin + worker nyata** mereset tepat approval+48 jam, expiry setelah refresh, dan nonpeserta ditolak. Screenshot desktop/admin/ponsel di folder bukti. Percobaan awal harness diperbaiki untuk semantik Flutter (toast/checkbox) dan sinkronisasi frame; hasil final benar-benar dijalankan ulang sampai lulus.
- [x] Serah terima: [panduan lokal](scripts/drive-attachments/README.md) berisi cara mencoba, kontrak API/skema, batas retensi, cleanup fixture, OAuth dan kebutuhan server. Sembilan hash konfigurasi/entrypoint rilis cocok dengan baseline, workflow deploy tidak berubah, literal secret OAuth pemilik tidak terdapat di build klien (`safety-check.json`). Build debug terpisah berhasil; tidak membuat APK/AAB, deploy, push, publish atau mengaktifkan billing. Android/iOS fisik dan host produksi belum diuji.
- [ ] Aktivasi publik di luar lingkup uji lokal ini: tentukan server 24 jam/HTTPS/secret store Firebase Admin dan OAuth, pastikan status consent/tokens, pemantauan quota/penghapusan, lalu uji host tujuan dan minta persetujuan aktivasi. Pemilik menyatakan belum ada server selain Firebase Hosting. Fitur tetap default OFF pada rilis; penghapusan produksi **belum aktif**.

### Berkas untuk fitur sementara

| Bagian | Lokasi dan perubahan |
| --- | --- |
| Backend baru | `functions/drive/policy.js`, `drive-store.js`, `service.js`, `http.js`, `worker.js`, `server.js` — validasi/Drive privat/API/retensi/worker; tidak diekspor entry Functions produksi |
| Penanda persetujuan | `lib/app/modules/admin_orders/controllers/admin_orders_controller.dart`, `functions/finance.js` — hanya metadata `approvedAt` saat konfirmasi pertama, tanpa perubahan harga/saldo/alur rilis |
| Model/file picker/API | `lib/app/data/models/chat_attachment.dart`, `lib/app/data/services/chat_attachment_files.dart`, `temporary_attachment_config.dart`, `temporary_attachment_api.dart` — kompatibilitas Blob lama dan penyedia Drive terisolasi |
| UI | `lib/app/modules/chat/controllers/chat_controller.dart`, `views/chat_room_view.dart`, `views/attachment_extensions_dialog.dart`; `lib/app/modules/admin_orders/views/admin_orders_view.dart` — progres/expiry/permintaan/keputusan |
| Entry lokal | `lib/main_attachments.dart` — demo Auth/Firestore, default OFF; `main.dart`, `main_pilot.dart`, versi/signing/pipeline tetap utuh |
| Tes | `functions/drive/test/*`, `functions/test/fulfill-purchase.integration.js`, `firebase-tests/temporary-attachments.rules.test.js`, `test/temporary_attachments_test.dart` |
| Reproduksi/progres | `scripts/drive-attachments/{seed.mjs,serve.cjs,browser-smoke.cjs,cleanup-fixtures.mjs,verify.mjs,README.md}`, `README.md`, `TODO.md`, `TODO_WEB.md` |

## Persiapan OAuth Google Drive pemilik — 4 Desember

- [x] Pemilik menentukan akun penyimpanan watashinolepdesu@gmail.com. Audit menemukan belum ada client OAuth/Drive backend; dependency google-auth-library tersedia di functions. Tidak menganggap email saja sudah memberi otorisasi.
- [x] Siapkan scripts/drive-owner/setup.mjs untuk check/connect/status, callback localhost:51832, scope drive.file + identitas, offline access, PKCE S256/state, verifikasi email pemilik dan vault Windows DPAPI. Secret/token tidak dicetak atau dimasukkan ke Flutter; folder/pola kredensial diabaikan Git.
- [x] Tulis panduan API/Branding/Audience/Test user/Data Access/Web client dan redirect URI tepat di scripts/drive-owner/README.md. OAuth Testing dengan akses Drive mempunyai refresh token tujuh hari; backend produksi/retensi belum ditetapkan.
- [x] Tujuh tes Node helper OAuth/DPAPI lulus: client/redirect, PKCE/state/scopes, identitas akun, izin offline, penolakan akun/Drive berbeda dan enkripsi Windows. check/status benar-benar dijalankan; keduanya menyatakan BELUM TERHUBUNG karena client.json/vault belum tersedia. Bukti di build/drive-owner/tests.log. Ini bukan hasil otorisasi akun nyata.
- [x] Client OAuth pemilik ditemukan di %LOCALAPPDATA%\Cermatify\Drive\client.json dan lulus validasi tipe Web/redirect lokal. Isi secret tidak ditampilkan. Helper connect dijalankan dan menunggu callback Google.
- [x] Pemilik menyelesaikan consent Google untuk watashinolepdesu@gmail.com. Callback helper benar-benar menampilkan TERHUBUNG setelah verifikasi ID token, scope drive.file dan identitas Drive. Perintah status kemudian benar-benar menampilkan TERVERIFIKASI dan Drive API dapat diakses. Vault Windows DPAPI tersimpan di %LOCALAPPDATA%\Cermatify\Drive\owner.dpapi, di luar repo/web root; secret/token tidak dicetak. Tool browser/Windows gagal diinisialisasi, sehingga pemilik memakai tautan consent langsung. Tidak mengunggah/menghapus file, deploy atau mengaktifkan billing.
- [x] Kelanjutan ditetapkan pemilik: 48 jam dan uji lokal dahulu. Backend upload 50 MB/unduh privat/penghapus/reset sudah diimplementasikan dan diuji pada bagian Lampiran Drive sementara di atas. Aktivasi publik menunggu server; mekanisme Firestore 700 KB tetap tersedia pada build biasa.

## Lanjutan 4 Desember 2026 — Identitas chat order dan lampiran privat

- [x] Audit alur pilihan mentor → orders.mentorId → riwayat → route chat → chatRooms. Temuan: order_history_controller.dart masih mengueri users privat untuk nama mentor; fallback Mentor Cermatify diteruskan sebagai partnerName yang mengalahkan profil aktual di chat_room_view.dart. ID tujuan memakai order.mentorId, tetapi belum divalidasi terhadap order pada pembukaan room/rules.
- [x] Pemilik memilih tetap Spark dengan batas 700 KB per file. Uploader Cloudinary publik tidak dipakai untuk lampiran proposal; tidak mengaktifkan billing, deploy atau build rilis.
- [x] Perbaiki hidrasi profil publik dan penguncian peserta/order di client serta Firestore Rules, tanpa memindahkan/menghapus pesan pengguna. orderChatPartner memvalidasi UID kedua pihak; URL membawa orderId agar refresh tetap pada percakapan order yang sama. Query nama mentor mencakup role mentor sesuai rules; judul chat mendahulukan profil aktual.
- [x] Implementasikan pilih/kirim/unduh lampiran privat pada chatRooms/{roomId}/attachments/{messageId}, terpisah dari metadata pesan. PDF/DOCX/JPG/PNG/TXT, maksimal 716800 byte (700 KB), tanpa URL publik. File dan pesan ditulis atomik; bytes tidak diikutkan ke stream/badge/list chat. Tombol tersedia pada ponsel dan desktop.
- [x] AccountPolicyGate kini menunggu stream sesi dan mengganti stream profil saat UID berubah, menggantikan currentUser yang disimpan sekali. Tiga tes pemulihan/login ulang/retry lulus. SDK Auth emulator web yang terpasang hanya memulihkan koneksi emulator otomatis pada hostname localhost; browser smoke memakai localhost, bukan 127.0.0.1. Tidak mengganti autentikasi atau origin produksi.
- [x] Uji final: seluruh Flutter 271/271; analyzer bersih; rules chat/lampiran 11/11 dan rules lama 29/29. Mencakup identitas order, akses nonpeserta, blokir, 700 KB/oversize, file orphan/immutable, teks lama, validasi format, serta layout 160/320/700/1100 px. Bukti di build/chat-order-attachments/.
- [x] Tujuh skenario browser final lulus: dua order/dua mentor, judul/UID tujuan, kirim teks, PDF privat dan bytes unduhan, refresh dengan orderId, mentor URL yang salah ditolak, serta mentor penerima mengunduh bytes yang sama. Data memakai fixture lokal; tidak membaca/mengubah order produksi.
- [x] Build debug web terpisah berhasil. Android assembleDebug pada source final berhasil memakai opsi perintah -Pkotlin.incremental=false setelah percobaan awal dihentikan akibat cache Kotlin lintas drive E/C. Tidak mengubah gradle.properties, versi 1.0.0+7, signing atau pipeline. Belum menguji dialog file pada perangkat Android/iOS fisik; kompilasi bukan uji perangkat.
- [x] Panduan/kontrak keamanan dan cara mencoba berada di docs/CHAT_ORDER_ATTACHMENTS.md. Delapan source/config rilis yang dilindungi cocok dengan baseline tugas chat. Tugas ini memang mengubah rules/dependency lokal untuk fitur chat; catatan hash bagian pilot di bawah adalah hasil historis sebelum tugas lanjutan ini. Tidak deploy/push/publish atau membuat AAB rilis.

File tugas chat: order_history_controller.dart, order_history_view.dart, chat_controller.dart, chat_room_view.dart, chat_list_view.dart, detail_mentor_view.dart, app_routes.dart/app_pages.dart; model chat_model.dart/chat_attachment.dart; service order_chat_identity.dart/chat_attachment_files.dart; account_policy_gate.dart; firestore.rules dan rules emulator hasil prepare; pubspec.yaml/lock serta registrant macOS yang dihasilkan dependency file_picker 13.4.1; tiga file test Flutter baru; firebase-tests/chat-attachments.rules.test.js; scripts/chat-local/{seed.mjs,serve.cjs,browser-smoke.cjs}; README.md, TODO_WEB.md dan panduan chat/pilot. Perubahan lama pengguna pada QR/admin/preloader/Play Store dipertahankan.

Batas aktivasi: source dan rules perlu diterapkan bersama setelah persetujuan publikasi. Fixture/pratinjau lokal berada di http://localhost:51831; backend produksi dan lima sesi pengguna nyata tidak diuji pada tugas chat. Tidak ada job retensi/purge baru yang diaktifkan; prosedur penghapusan harus menyertakan subkoleksi attachments.

## 1. Audit dan isolasi

- [x] Baca instruksi yang tersedia, README.md, pubspec.yaml, firebase.json, status Git dan checklist TODO_WEB.md. Tidak ditemukan AGENTS.md tambahan dalam area yang diperiksa. README memiliki beberapa informasi rilis lama; konfigurasi aktual menjadi acuan.
- [x] Petakan stack: Flutter 3.44.4, GetX, Firebase Authentication, Firestore dan Cloudinary untuk gambar; backend Node 22/Firebase Functions tersedia di functions/. Rilis saat ini 1.0.0+7. Tidak ada REST API aktif terpisah.
- [x] Petakan peran customer/mentor/admin: lib/app/data/services/session_state.dart, lib/app/routes/route_access_middleware.dart dan firestore.rules. Cache peran hanya untuk navigasi; akses data harus diperiksa server.
- [x] Petakan fondasi yang dipakai kembali: kategori/layanan Competition pada lib/app/modules/complink/; profil mentor di publicProfiles dan users; order pada lib/app/modules/order/; chat per order pada lib/app/modules/chat/; pelaporan/admin moderasi pada lib/app/data/services/moderation_service.dart dan lib/app/modules/moderation/.
- [x] Konfirmasi gap berdasarkan source: belum ada slot/reservasi, brief terstruktur, agenda 30 menit, ringkasan/langkah revisi lintas sesi atau feedback privat dua pihak. Judul Ringkasan pendampingan adalah metrik dashboard. Upload yang ada memakai gambar Cloudinary unsigned, bukan mekanisme unggah dokumen privat. Pilot tidak membuat uploader baru; draft dibawa sendiri saat sesi.
- [x] Buat branch codex/pilot-review-proposal-lomba dan simpan baseline perubahan lokal serta hash konfigurasi rilis di build/pilot-mentoring/baseline.json. Tidak melakukan stash/reset.
- [x] Pisahkan backend di functions/pilot/ dan konfigurasi lokal firebase.pilot.json. Flag CERMATIFY_MENTORING_PILOT default OFF; entrypoint lib/main_pilot.dart memerlukan proyek demo/emulator. Entry Functions produksi, main.dart, pipeline dan konfigurasi rilis tetap utuh.

## 2. Backend dan akses

- [x] Implementasikan slot 30 menit dan brief/keputusan/jadwal/Meet di functions/pilot/service.js. Mentor harus menandai brief sudah dibaca; konfirmasi memerlukan Meet yang valid.
- [x] Gunakan transaksi Firestore untuk reservasi, pembatalan, reschedule dan no-show. Satu slot dikonfirmasi sekali; permintaan lain diselesaikan sebagai ditolak. Slot dimulai menit 00/30 sehingga slot 30 menit tidak saling tumpang tindih.
- [x] Implementasikan persiapan mentor privat, ringkasan, 1–3 revisi/tenggat/progres dan history peserta/mentor yang sama. Waktu pertama langkah dicentang dipertahankan untuk metrik 7 hari.
- [x] Feedback hanya penulis/admin; laporan masuk moderationReports yang sudah dipakai admin. Handler tidak mencatat payload atau URL. Rules pilot hanya dihasilkan untuk emulator; seluruh tulis langsung ditolak, termasuk oleh client admin.
- [x] Delapan tes backend dan empat tes rules lulus pada Firestore emulator. Mencakup siklus penuh, konfirmasi bersamaan, pembatalan/reschedule/no-show, akses nonpeserta, Meet tidak aman, feedback privat, write bypass dan metrik 7 hari. Bukti source final berada di backend-tests-final.log/rules-tests-final.log dalam build/pilot-mentoring; verifikasi callable/UI selesai pada bagian 4.

## 3. Flutter MVP

- [x] Entry Competition meneruskan cabang yang sudah dipilih; pintu masuk profil untuk tiga peran dan beranda mentor. Route /mentoring-pilot hanya terdaftar setelah konfigurasi emulator lokal; default OFF diuji.
- [x] Tampilkan profil/keahlian mentor, hasil sesi/durasi/slot WIB, brief target-kendala-tenggat, opsi membawa draft dan status booking pada lib/app/modules/mentoring_pilot/.
- [x] Mentor mengelola slot, membaca brief sebelum keputusan, menyimpan persiapan privat dan melihat agenda 5–20–5. Backend menolak keputusan tanpa penandaan brief dibaca.
- [x] Meet/jadwal setelah konfirmasi; admin mengelola link, pencatatan reminder manual (bukan pengiriman otomatis), reschedule, batal dan no-show.
- [x] Ringkasan/1–3 langkah dengan tenggat, centang progres mahasiswa, booking ulang/riwayat pasangan mentor, feedback privat dan laporan ke moderationReports yang sudah ada. Lima tes Flutter pilot lulus termasuk siklus UI dan layar 320 px.

## 4. Verifikasi dan serah terima

- [x] Jalankan 8 tes transaksi backend, 4 tes rules, 5 tes Flutter pilot serta callable smoke memakai token Auth emulator tiga peran; termasuk booking, ringkasan, progres dicentang, privacy dan pelaporan. Dua puluh unit test backend lama juga lulus. Bukti di build/pilot-mentoring/.
- [x] Seluruh 257 tes Flutter dengan konfigurasi default OFF lulus (termasuk 5 tes pilot memakai fixture terisolasi). Mencakup regresi landing/navigasi/login/Competition/workspace/riwayat order/chat dan guard yang tersedia dalam suite. Analyzer bersih. Sebelas file rilis/source dan 68 artefak build/web lama cocok dengan baseline; tidak membuat APK/AAB atau mengubah pipeline.
- [x] Siapkan panduan dan skenario lima sesi/tiga mentor, seed lima mahasiswa + tiga mentor + admin + nonpeserta, serta metrik peserta unik dengan langkah pertama selesai dalam 7 hari di docs/MENTORING_PILOT.md dan pilot/seed.mjs. Ini rencana/fixture lokal, bukan capaian lima sesi nyata.
- [x] Dokumentasikan cara mencoba, kontrak data/API, skenario 5 sesi, metrik 7 hari, manual operasi, keputusan terbuka dan batas integrasi di docs/MENTORING_PILOT.md. Build debug terpisah berhasil. Delapan pemeriksaan browser dengan Auth/Functions/Firestore emulator lulus sampai langkah revisi dicentang, feedback privat dan akses nonpeserta/admin. Inventaris file di bawah membedakan pekerjaan pilot dari perubahan lokal pengguna sebelumnya.

## Blocker dan keputusan

- Backend Functions pilot hanya dijalankan lokal. Status billing produksi terakhir yang tercatat Spark, tidak ditinjau/diubah pada tugas ini. Tidak menganggap integrasi produksi sudah siap.
- Booking pilot belum terhubung ke lampiran draft. Pengembangan chat order tanggal 4 Desember menambahkan file privat kecil, tetapi booking pilot bukan order chat dan tidak otomatis mendapat ruang/upload baru. Draft pilot tetap dibawa saat sesi; uploader publik tidak dipakai untuk proposal.
- Pertemuan memakai Meet eksternal yang diisi mentor/admin; reminder, sengketa dan keputusan kebijakan pilot ditangani manual. Tidak menambah chat, video internal, pembayaran atau rating publik.

## Hasil pengujian

Hasil pada source final: backend pilot 8/8; rules 4/4; unit backend lama 20/20; seluruh Flutter 257/257 (5 di antaranya tes pilot); analyzer bersih; callable smoke tiga peran lulus; browser lokal 8/8 lulus. Build debug web terpisah berhasil (73,8 detik pada build terakhir). Bukti masing-masing berada di build/pilot-mentoring/*final.log, callable-smoke.json, browser-checks.json dan safety-check.json. Tes Node memakai host 24.22.1; target runtime Functions tetap 22, belum diuji di produksi. Android/iOS fisik, pertemuan/reminder nyata, dan lima sesi peserta nyata belum diuji. Fixture/clock test tidak dianggap capaian usaha.

## Inventaris file pilot

| Bagian | File baru atau diperbarui |
| --- | --- |
| Pelacakan/panduan | TODO.md, README.md, TODO_WEB.md, docs/MENTORING_PILOT.md |
| Isolasi Flutter | lib/main_pilot.dart, lib/app/data/services/mentoring_pilot_config.dart |
| Model dan akses API | lib/app/modules/mentoring_pilot/mentoring_pilot_models.dart, mentoring_pilot_repository.dart |
| Antarmuka pilot | lib/app/modules/mentoring_pilot/mentoring_pilot_view.dart, pilot_forms.dart |
| Entry yang digate | lib/app/routes/app_pages.dart, lib/app/modules/complink/views/complink_view.dart, lib/app/modules/mentor_home/views/mentor_home_view.dart, lib/app/modules/profile/views/profile_view.dart |
| Backend lokal | functions/pilot/index.js, functions/pilot/service.js, functions/pilot/package.json |
| Konfigurasi/rules lokal | firebase.pilot.json, pilot/firestore.additions.rules, pilot/firestore.rules, pilot/prepare.cjs |
| Seed/preview/verifikasi | pilot/seed.mjs, pilot/callable-smoke.mjs, pilot/serve-local.cjs, pilot/verify-safety.cjs, pilot/browser-fixture.mjs, pilot/browser-smoke.cjs |
| Tes | functions/test/mentoring-pilot.integration.js, firebase-tests/mentoring-pilot.rules.test.js, test/mentoring_pilot_test.dart |

main.dart, pubspec/lock, Android/signing, Functions index/package produksi, firebase.json/.firebaserc, firestore.rules produksi, workflow dan dokumen rilis Play Store tidak diubah oleh pekerjaan pilot. Perubahan lama yang sudah ada pada beberapa file tersebut dipertahankan; hash dibandingkan dengan awal tugas, bukan dengan HEAD Git. Bukti/screenshot/hasil build internal tetap di build/pilot-mentoring/.

## Keputusan tim sebelum pilot dengan peserta nyata

- Tetapkan 2–3 mentor, lima mahasiswa, PIC admin dan kalender sesi.
- Sepakati SLA konfirmasi/reminder serta penanganan reschedule, pembatalan/no-show dan keluhan; aplikasi hanya mencatat operasi manual, tidak menjanjikan refund/kompensasi.
- Sepakati ukuran kualitas feedback/revisi selain centang progres dan penanganan data/retensi.
- Tentukan dan verifikasi backend untuk akses di luar localhost, runtime Node 22 serta target Android/iOS. Tidak ada aktivasi produksi atau perubahan biaya melalui tugas ini.
