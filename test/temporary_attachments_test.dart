import 'dart:convert';
import 'dart:typed_data';
import 'package:cermatify/app/data/models/chat_attachment.dart';
import 'package:cermatify/app/data/services/temporary_attachment_api.dart';
import 'package:cermatify/app/data/services/temporary_attachment_config.dart';
import 'package:cermatify/app/modules/chat/views/chat_room_view.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';

class RecordingAdapter implements HttpClientAdapter {
  final requests = <RequestOptions>[];
  int status = 200;
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    if (requestStream != null) await requestStream.drain<void>();
    final data = options.path.endsWith('/uploads')
        ? {'id': 'private-record', 'state': 'reserved'}
        : {'ok': true};
    return ResponseBody.fromString(
      jsonEncode(data),
      status,
      headers: {
        Headers.contentTypeHeader: ['application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));
  test(
    'temporary provider is default off, cannot connect to a production project by flag alone',
    () {
      expect(TemporaryAttachmentConfig.enabled, false);
      expect(TemporaryAttachmentConfig.available, false);
      expect(
        () =>
            TemporaryAttachmentConfig.markLocalReady('cermatify', 'localhost'),
        throwsStateError,
      );
    },
  );
  test('50 MB is opt-in; legacy 700 KB validation remains unchanged', () {
    final bytes = Uint8List(50 * 1024 * 1024)
      ..setRange(0, 5, utf8.encode('%PDF-'));
    expect(
      () => SelectedChatAttachment.validate('draft.pdf', bytes),
      throwsFormatException,
    );
    expect(
      SelectedChatAttachment.validate(
        'draft.pdf',
        bytes,
        maxSizeBytes: TemporaryAttachmentConfig.maxSizeBytes,
      ).bytes.length,
      50 * 1024 * 1024,
    );
    expect(
      () => SelectedChatAttachment.validate(
        'draft.pdf',
        Uint8List(50 * 1024 * 1024 + 1),
        maxSizeBytes: TemporaryAttachmentConfig.maxSizeBytes,
      ),
      throwsFormatException,
    );
  });
  test(
    'remote metadata round-trips and enforces exact expiry without a public link',
    () {
      final deadline = DateTime.utc(2026, 12, 6, 8);
      final file = ChatAttachment(
        id: 'file',
        name: 'draft.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 100,
        storage: 'drive',
        state: 'available',
        expiresAt: deadline,
      );
      final parsed = ChatAttachment.fromJson(file.toJson());
      expect(
        parsed.expiredAt(deadline.subtract(const Duration(milliseconds: 1))),
        false,
      );
      expect(parsed.expiredAt(deadline), true);
      expect(parsed.toJson().toString(), isNot(contains('http')));
      expect(
        parsed.toJson().keys,
        containsAll(['storage', 'expiresAt', 'state']),
      );
      expect(
        ChatAttachment.fromJson({
          ...file.toJson(),
          'state': 'expired',
        }).expiredAt(deadline.subtract(const Duration(days: 1))),
        true,
      );
    },
  );
  test(
    'upload uses fresh Firebase bearer headers, private metadata and an idempotency ID',
    () async {
      final adapter = RecordingAdapter(),
          dio = Dio()..httpClientAdapter = adapter;
      var tokens = 0;
      final api = TemporaryAttachmentApi(
        dio: dio,
        baseUri: Uri.parse('http://localhost:51833'),
        tokenProvider: () async => 'local-token-${++tokens}',
      );
      final file = SelectedChatAttachment.validate(
        'draft.pdf',
        Uint8List.fromList(utf8.encode('%PDF-test')),
      );
      await api.upload(
        roomId: 'room',
        requestId: 'request-one',
        attachment: file,
        message: 'Review',
        onProgress: (_) {},
      );
      expect(adapter.requests.length, 2);
      expect(
        adapter.requests[0].headers['Authorization'],
        'Bearer local-token-1',
      );
      expect(
        adapter.requests[1].headers['Authorization'],
        'Bearer local-token-2',
      );
      expect((adapter.requests.first.data as Map)['requestId'], 'request-one');
      expect(adapter.requests.last.method, 'PUT');
      expect(adapter.requests.last.data, file.bytes);
      expect(
        adapter.requests.last.headers.toString(),
        isNot(contains('refresh')),
      );
    },
  );
  test(
    'provider errors never expose request options, tokens or URLs to the UI',
    () async {
      final adapter = RecordingAdapter()..status = 503;
      final api = TemporaryAttachmentApi(
        dio: Dio()..httpClientAdapter = adapter,
        tokenProvider: () async => 'synthetic-secret',
        baseUri: Uri.parse('http://localhost:51833'),
      );
      await expectLater(
        api.extensions(),
        throwsA(
          isA<TemporaryAttachmentException>()
              .having(
                (error) => error.message,
                'safe message',
                isNot(contains('synthetic-secret')),
              )
              .having(
                (error) => error.message,
                'no URL',
                isNot(contains('http')),
              ),
        ),
      );
    },
  );
  for (final width in [320.0, 700.0]) {
    testWidgets('expired files cannot be tapped and progress fits at $width', (
      tester,
    ) async {
      tester.view.physicalSize = Size(width, 800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      var downloads = 0;
      final now = DateTime.utc(2026, 12, 6, 8);
      final file = ChatAttachment(
        id: 'file',
        name: 'draft.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 100,
        storage: 'drive',
        state: 'available',
        expiresAt: now,
      );
      final text = TextEditingController(), focus = FocusNode();
      addTearDown(text.dispose);
      addTearDown(focus.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                ChatAttachmentCard(
                  attachment: file,
                  isMine: false,
                  now: now,
                  onDownload: () => downloads++,
                ),
                ChatMessageComposer(
                  textController: text,
                  focusNode: focus,
                  compact: width < 600,
                  isSending: true,
                  onSend: () {},
                  uploadProgress: 1,
                  attachmentHint: 'Lampiran privat · maksimal 50 MB · 48 jam',
                ),
              ],
            ),
          ),
        ),
      );
      expect(find.text('Kedaluwarsa'), findsOneWidget);
      final button = tester.widget<TextButton>(
        find.byKey(const ValueKey('download-chat-attachment-file')),
      );
      expect(button.onPressed, isNull);
      expect(downloads, 0);
      expect(find.text('Menyimpan lampiran secara privat...'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }
}
