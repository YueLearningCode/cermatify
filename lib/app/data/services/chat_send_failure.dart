import 'package:firebase_core/firebase_core.dart';
import 'temporary_attachment_api.dart';

/// Explain the failing layer without exposing SDK payloads, filenames or tokens.
String chatSendFailure(Object error, {required bool hasAttachment}) {
  if (error is TemporaryAttachmentException) return error.message;
  if (error is FormatException) return error.message;
  if (error is FirebaseException) {
    switch (error.code) {
      case 'permission-denied':
        return hasAttachment
            ? 'Akses lampiran ditolak oleh backend. Periksa izin penyimpanan, status akun/order, dan akses peserta.'
            : 'Akses mengirim pesan ditolak. Periksa status akun, peserta order, atau blokir pengguna.';
      case 'unavailable':
      case 'deadline-exceeded':
      case 'network-request-failed':
        return 'Layanan belum dapat dihubungi. Coba kirim kembali; isi pesan dan pilihan file tetap dipertahankan.';
      case 'unauthenticated':
      case 'user-token-expired':
      case 'invalid-user-token':
        return 'Sesi login tidak valid. Silakan masuk kembali sebelum mengirim.';
      case 'not-found':
        return 'Order atau percakapan tidak ditemukan. Buka kembali chat melalui riwayat order.';
    }
  }
  if (error is StateError) {
    return 'Percakapan berubah atau tidak sesuai dengan order. Buka kembali chat melalui riwayat order.';
  }
  return 'Pesan belum dapat dikirim. Silakan coba kembali atau hubungi admin jika berulang.';
}
