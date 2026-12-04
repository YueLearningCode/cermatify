# Menghubungkan Google Drive pemilik Cermatify

Target akun Drive: **watashinolepdesu@gmail.com**. Alat ini hanya menyiapkan OAuth pemilik dan memeriksa identitas/akses Drive. Belum mengubah lampiran 700 KB, mengunggah file, membuat folder, menghapus data, menjalankan backend publik, atau mengaktifkan billing/deployment/rilis Play Store.

Status terverifikasi 4 Desember 2026: pemilik menyelesaikan consent Google; callback menampilkan TERHUBUNG dan perintah status terpisah menampilkan TERVERIFIKASI untuk akun target melalui Drive API nyata. Vault Windows lokal telah dibuat. Status ini bukan bukti bahwa backend unggah/retensi sudah berjalan; status OAuth Testing/Production perlu ditinjau sebelum operasional terjadwal.

## 1. Aktifkan API

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dengan akun yang mempunyai akses mengelola proyek `cermatify`.
2. Jika akun Drive target tidak punya akses proyek, pembuatan client dapat dilakukan akun pengelola proyek. Akun yang memberi izin Drive nanti tetap watashinolepdesu@gmail.com. Tidak perlu memberikan akun tersebut akses admin Firebase hanya untuk otorisasi Drive.
3. Pilih proyek `cermatify`. Buka **APIs & Services → Library → Google Drive API → Enable**.

Untuk akses Drive privat, gunakan OAuth Client ID; API key saja tidak memberikan izin membaca Drive pribadi. Tidak memakai Firebase service-account key sebagai pemilik ruang Drive personal.

## 2. Google Auth Platform

Jika setup OAuth proyek belum ada, buka **Google Auth Platform → Branding → Get started**:

| Bagian | Isian |
| --- | --- |
| App name | Cermatify Drive |
| User support email | Akun pengelola yang tersedia di daftar |
| Audience/User type | External, karena akun target adalah Gmail personal |
| Developer contact | Alamat pengelola yang aktif; dapat menggunakan watashinolepdesu@gmail.com |

Jika proyek sudah memiliki branding/OAuth, gunakan pengaturan yang ada dan tinjau dampaknya sebelum mengubah branding bersama aplikasi lain. Jangan mengubah client login Android/Firebase yang sudah ada.

Pada **Audience**, gunakan status **Testing** untuk koneksi awal dan tambahkan **Test user** `watashinolepdesu@gmail.com`.

Pada **Data Access → Add or remove scopes**, tambahkan:

```text
openid
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/drive.file
```

`drive.file` membatasi aplikasi ke file yang dibuat aplikasi atau secara khusus diberikan kepadanya; bukan seluruh isi Drive. Akun aplikasi/mahasiswa lain tidak perlu memberi akses seluruh Drive pemilik. Folder penyimpanan nantinya dibuat oleh aplikasi agar masuk dalam izin tersebut.

## 3. Buat client OAuth

1. **Google Auth Platform → Clients → Create client**.
2. Application type: **Web application**. Otorisasi ini untuk pengelola file di backend/alur setup lokal, bukan client Android untuk login mahasiswa.
3. Name: **Cermatify Drive Owner Local**.
4. **Authorized JavaScript origins**: kosong untuk helper server lokal ini.
5. **Authorized redirect URIs**: isi tepat berikut, tanpa menambah slash di akhir:

```text
http://localhost:51832/oauth/google/callback
```

6. **Create**, lalu unduh JSON client. Simpan sebagai:

```text
C:\Users\Author RY\AppData\Local\Cermatify\Drive\client.json
```

Lokasi tersebut adalah `%LOCALAPPDATA%\Cermatify\Drive`, di luar repo dan web root Laragon. Helper membuat foldernya saat perintah check dijalankan. Pola nama unduhan client_secret*.json juga diabaikan Git sebagai perlindungan bila file tersimpan tidak sengaja di repo. File JSON berisi secret: jangan ditempel ke chat, screenshot atau commit. OAuth client ini boleh berada di proyek yang dikelola akun lain; saat consent, pilih akun Drive target.

## 4. Periksa dan berikan izin

Dependency memakai google-auth-library yang sudah ada pada functions/node_modules. Tidak menambah dependency Flutter atau mengubah pipeline.

Dari root repo:

```powershell
node scripts/drive-owner/setup.mjs check
node scripts/drive-owner/setup.mjs connect
```

Terminal mencetak URL persetujuan Google. Buka URL itu, pilih **watashinolepdesu@gmail.com**, periksa nama aplikasi dan izin, lalu berikan izin jika sesuai. Jangan meneruskan authorization code/URL callback ke chat. Callback hanya menerima state sesi tersebut melalui loopback dan berakhir setelah 10 menit.

Helper menggunakan PKCE S256, state acak, ID token terverifikasi dan pemeriksaan pemilik Drive. Akun lain ditolak meskipun login_hint diubah pengguna. Helper membaca informasi akun/kuota Drive untuk verifikasi; tidak mengunggah/menghapus file.

Jika berhasil, terminal menampilkan **TERHUBUNG**. Kredensial dan refresh token disimpan terenkripsi melalui **Windows DPAPI CurrentUser** di `%LOCALAPPDATA%\Cermatify\Drive\owner.dpapi`. File ini terikat akun Windows tersebut; bukan format untuk diunggah ke Firebase Hosting atau dipindah ke server lain. Salinan JSON unduhan juga harus dikelola sebagai secret.

Verifikasi ulang akses, tanpa menampilkan secret:

```powershell
node scripts/drive-owner/setup.mjs status
```

Perintah check hanya memeriksa konfigurasi lokal. Status TERHUBUNG/TERVERIFIKASI baru berarti autentikasi nyata berhasil; tes mock tidak dianggap akun terhubung.

## 5. Batas tahap ini

- Refresh token untuk OAuth External berstatus Testing dengan akses Drive berakhir setelah tujuh hari. Koneksi awal ini belum cocok untuk pekerjaan terjadwal tanpa pemeliharaan. Tinjau konfigurasi OAuth produksi sebelum operasional; jangan menyamakan publikasi OAuth dengan rilis Play Store. Tidak ada perubahan status OAuth otomatis melalui helper.
- Belum ada backend publik untuk verifikasi Firebase ID token, sesi unggah 50 MB, streaming unduh privat, metadata/izin file, pencatatan kedaluwarsa, retry/penghapusan dan penanganan kegagalan. Lokasi backend serta masa simpan harus diputuskan sebelum mengganti lampiran yang berjalan.
- Izin baru tidak otomatis memberikan akses ke folder/file lama yang dibuat di luar aplikasi. Jangan memperluas scope ke seluruh Drive untuk melewati pembatasan tersebut.
- Akun tetap dapat mencabut izin. Backend harus menangani token kedaluwarsa/dicabut; koneksi tidak dijanjikan permanen.

## Pengujian lokal

```powershell
node --test scripts/drive-owner/oauth.test.mjs
```

Tes memakai token/akun sintetis, kecuali tes enkripsi DPAPI lokal dengan data dummy. Tidak memanggil Drive atau memberi consent ke akun nyata. Hasil tes dan status koneksi aktual dicatat pada TODO.md.

Sumber resmi: [konfigurasi consent](https://developers.google.com/workspace/guides/configure-oauth-consent), [pembuatan client](https://developers.google.com/workspace/guides/create-credentials), [drive.file](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [offline access](https://developers.google.com/identity/protocols/oauth2/web-server), [masa berlaku refresh token](https://developers.google.com/identity/protocols/oauth2#expiration), [keamanan OAuth](https://developers.google.com/identity/protocols/oauth2/resources/best-practices).
