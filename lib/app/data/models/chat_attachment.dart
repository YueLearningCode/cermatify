import 'dart:convert';
import 'dart:typed_data';
import 'package:cloud_firestore/cloud_firestore.dart';

class ChatAttachment {
  const ChatAttachment({
    required this.id,
    required this.name,
    required this.mimeType,
    required this.sizeBytes,
    this.storage,
    this.expiresAt,
    this.state,
  });

  static const maxSizeBytes = 700 * 1024;
  static const mimeTypes = <String, String>{
    'pdf': 'application/pdf',
    'docx':
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'txt': 'text/plain',
  };
  final String id;
  final String name;
  final String mimeType;
  final int sizeBytes;
  final String? storage;
  final DateTime? expiresAt;
  final String? state;
  bool get isTemporary => storage == 'drive';
  bool expiredAt(DateTime now) =>
      isTemporary &&
      (state != 'available' || expiresAt == null || !now.isBefore(expiresAt!));

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'mimeType': mimeType,
    'sizeBytes': sizeBytes,
    if (storage != null) 'storage': storage,
    if (expiresAt != null) 'expiresAt': expiresAt!.millisecondsSinceEpoch,
    if (state != null) 'state': state,
  };

  factory ChatAttachment.fromJson(Map<String, dynamic> value) => ChatAttachment(
    id: value['id'] as String,
    name: value['name'] as String,
    mimeType: value['mimeType'] as String,
    sizeBytes: value['sizeBytes'] as int,
    storage: value['storage'] as String?,
    expiresAt: switch (value['expiresAt']) {
      Timestamp time => time.toDate(),
      int time => DateTime.fromMillisecondsSinceEpoch(time),
      _ => null,
    },
    state: value['state'] as String?,
  );
}

class SelectedChatAttachment {
  SelectedChatAttachment._(this.name, this.mimeType, this.bytes);
  final String name;
  final String mimeType;
  final Uint8List bytes;

  factory SelectedChatAttachment.validate(
    String filename,
    Uint8List bytes, {
    int maxSizeBytes = ChatAttachment.maxSizeBytes,
  }) {
    if (bytes.isEmpty) throw const FormatException('File kosong.');
    if (bytes.length > maxSizeBytes) {
      throw FormatException(
        maxSizeBytes == ChatAttachment.maxSizeBytes
            ? 'Ukuran lampiran maksimal 700 KB.'
            : 'Ukuran lampiran maksimal 50 MB.',
      );
    }
    final base = filename.split(RegExp(r'[/\\]')).last;
    final extension = base.contains('.')
        ? base.split('.').last.toLowerCase()
        : '';
    final mime = ChatAttachment.mimeTypes[extension];
    if (mime == null) {
      throw const FormatException('Gunakan PDF, DOCX, JPG, PNG, atau TXT.');
    }
    var safe = base.replaceAll(RegExp(r'[^a-zA-Z0-9._ -]'), '_').trim();
    safe = '${safe.substring(0, safe.lastIndexOf('.'))}.$extension';
    if (safe.length > 120) safe = '${safe.substring(0, 110)}.$extension';
    bool starts(List<int> prefix) =>
        bytes.length >= prefix.length &&
        List.generate(
          prefix.length,
          (i) => bytes[i] == prefix[i],
        ).every((v) => v);
    bool hasName(String name) => latin1.decode(bytes).contains(name);
    final matches = switch (extension) {
      'pdf' => starts([37, 80, 68, 70, 45]),
      'jpg' || 'jpeg' => starts([255, 216, 255]),
      'png' => starts([137, 80, 78, 71, 13, 10, 26, 10]),
      'docx' =>
        starts([80, 75, 3, 4]) &&
            hasName('[Content_Types].xml') &&
            hasName('word/'),
      'txt' => !bytes.contains(0) && _isUtf8(bytes),
      _ => false,
    };
    if (!matches) {
      throw const FormatException('Isi file tidak sesuai format namanya.');
    }
    return SelectedChatAttachment._(safe, mime, Uint8List.fromList(bytes));
  }

  static bool _isUtf8(Uint8List bytes) {
    try {
      utf8.decode(bytes);
      return true;
    } on FormatException {
      return false;
    }
  }

  ChatAttachment metadata(String id) => ChatAttachment(
    id: id,
    name: name,
    mimeType: mimeType,
    sizeBytes: bytes.length,
  );
}
