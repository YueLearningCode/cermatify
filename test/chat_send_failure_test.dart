import 'package:cermatify/app/data/services/chat_send_failure.dart';
import 'package:cermatify/app/data/services/temporary_attachment_api.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'Firestore rejection reports access rather than assuming a network error',
    () {
      final error = FirebaseException(
        plugin: 'cloud_firestore',
        code: 'permission-denied',
        message: 'sensitive SDK details',
      );
      final message = chatSendFailure(error, hasAttachment: true);
      expect(message, contains('Akses lampiran ditolak'));
      expect(message, isNot(contains('sensitive SDK details')));
      expect(message, isNot(contains('Koneksi')));
      expect(
        chatSendFailure(error, hasAttachment: false),
        contains('Akses mengirim pesan ditolak'),
      );
    },
  );
  test(
    'network errors, expired login and room changes have distinct recovery instructions',
    () {
      expect(
        chatSendFailure(
          FirebaseException(plugin: 'cloud_firestore', code: 'unavailable'),
          hasAttachment: true,
        ),
        contains('pilihan file tetap dipertahankan'),
      );
      expect(
        chatSendFailure(
          FirebaseException(plugin: 'cloud_firestore', code: 'unauthenticated'),
          hasAttachment: true,
        ),
        contains('masuk kembali'),
      );
      expect(
        chatSendFailure(StateError('private room ID'), hasAttachment: true),
        contains('riwayat order'),
      );
    },
  );
  test(
    'safe provider errors are retained and unexpected errors never reveal SDK secrets',
    () {
      expect(
        chatSendFailure(
          const TemporaryAttachmentException('Order belum disetujui.'),
          hasAttachment: true,
        ),
        'Order belum disetujui.',
      );
      expect(
        chatSendFailure(
          Exception('Bearer private-token or private document'),
          hasAttachment: true,
        ),
        isNot(contains('private')),
      );
    },
  );
}
