import 'dart:typed_data';
import 'package:file_picker/file_picker.dart';
import '../models/chat_attachment.dart';

/// Native/browser file dialogs only; no public URL or Cloudinary upload.
class ChatAttachmentFiles {
  Future<SelectedChatAttachment?> pick({
    int maxSizeBytes = ChatAttachment.maxSizeBytes,
  }) async {
    final limit = maxSizeBytes == ChatAttachment.maxSizeBytes
        ? '700 KB'
        : '50 MB';
    final file = await FilePicker.pickFile(
      type: FileType.custom,
      allowedExtensions: ChatAttachment.mimeTypes.keys.toList(),
      dialogTitle: 'Pilih lampiran privat (maksimal $limit)',
    );
    if (file == null) return null;
    final size = await file.length();
    if (size == null || size > maxSizeBytes) {
      throw FormatException(
        'Ukuran lampiran tidak dapat dibaca atau melebihi $limit.',
      );
    }
    return SelectedChatAttachment.validate(
      file.name,
      await file.readAsBytes(),
      maxSizeBytes: maxSizeBytes,
    );
  }

  Future<void> save(ChatAttachment attachment, Uint8List bytes) async {
    await FilePicker.saveFile(
      fileName: attachment.name,
      bytes: bytes,
      mimeType: attachment.mimeType,
      dialogTitle: 'Simpan lampiran chat',
    );
  }
}
