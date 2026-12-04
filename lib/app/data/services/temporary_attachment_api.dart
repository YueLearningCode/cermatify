import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';
import '../models/chat_attachment.dart';
import 'temporary_attachment_config.dart';

class TemporaryAttachmentException implements Exception {
  const TemporaryAttachmentException(this.message);
  final String message;
  @override
  String toString() => message;
}

class TemporaryAttachmentApi {
  TemporaryAttachmentApi({
    Dio? dio,
    Future<String?> Function()? tokenProvider,
    Uri? baseUri,
  }) : _dio =
           dio ??
           Dio(
             BaseOptions(
               connectTimeout: const Duration(seconds: 20),
               sendTimeout: const Duration(minutes: 15),
               receiveTimeout: const Duration(minutes: 20),
             ),
           ),
       _tokenProvider =
           tokenProvider ??
           (() async => FirebaseAuth.instance.currentUser?.getIdToken()),
       _baseUri = baseUri ?? TemporaryAttachmentConfig.baseUri;
  final Dio _dio;
  final Future<String?> Function() _tokenProvider;
  final Uri _baseUri;
  Future<Response<dynamic>> _request(
    String path, {
    String method = 'GET',
    Object? data,
    String? contentType,
    ResponseType? responseType,
    ProgressCallback? progress,
  }) async {
    final token = await _tokenProvider();
    if (token == null) {
      throw const TemporaryAttachmentException('Login diperlukan.');
    }
    try {
      return await _dio.requestUri(
        _baseUri.resolve(path),
        data: data,
        options: Options(
          method: method,
          responseType: responseType,
          contentType: contentType,
          headers: {'Authorization': 'Bearer $token'},
        ),
        onSendProgress: progress,
      );
    } on DioException catch (error) {
      final value = error.response?.data;
      // Bytes responses also use bytes for errors; do not show raw bodies,
      // request options, URLs or authorization headers in a snackbar/log.
      throw TemporaryAttachmentException(
        value is Map && value['message'] is String
            ? value['message'] as String
            : error.response?.statusCode == 410
            ? 'Lampiran sudah kedaluwarsa dan tidak dapat diunduh.'
            : 'Penyimpanan belum dapat diakses. Coba lagi atau hubungi admin.',
      );
    }
  }

  String _room(String roomId) => '/v1/rooms/${Uri.encodeComponent(roomId)}';
  Future<void> upload({
    required String roomId,
    required String requestId,
    required SelectedChatAttachment attachment,
    required String message,
    required void Function(double) onProgress,
  }) async {
    final response = await _request(
      '${_room(roomId)}/uploads',
      method: 'POST',
      data: {
        'requestId': requestId,
        'name': attachment.name,
        'mimeType': attachment.mimeType,
        'sizeBytes': attachment.bytes.length,
        'message': message,
      },
    );
    final id = response.data['id'] as String;
    if (response.data['state'] == 'available') return;
    await _request(
      '${_room(roomId)}/uploads/$id',
      method: 'PUT',
      data: attachment.bytes,
      contentType: attachment.mimeType,
      progress: (sent, total) {
        if (total > 0) onProgress((sent / total).clamp(0, 1));
      },
    );
  }

  Future<Uint8List> download(String roomId, ChatAttachment file) async {
    final response = await _request(
      '${_room(roomId)}/files/${Uri.encodeComponent(file.id)}',
      responseType: ResponseType.bytes,
    );
    final bytes = Uint8List.fromList((response.data as List).cast<int>());
    if (bytes.length != file.sizeBytes) {
      throw const TemporaryAttachmentException('Ukuran lampiran tidak sesuai.');
    }
    SelectedChatAttachment.validate(
      file.name,
      bytes,
      maxSizeBytes: TemporaryAttachmentConfig.maxSizeBytes,
    );
    return bytes;
  }

  Future<void> requestExtension(String roomId) async {
    await _request(
      '${_room(roomId)}/extensions',
      method: 'POST',
      data: <String, dynamic>{},
    );
  }

  Future<List<Map<String, dynamic>>> extensions() async {
    final response = await _request('/v1/extensions');
    return (response.data['items'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<void> decide(String id, bool approve) async {
    await _request(
      '/v1/extensions/${Uri.encodeComponent(id)}',
      method: 'POST',
      data: {'approve': approve},
    );
  }
}
