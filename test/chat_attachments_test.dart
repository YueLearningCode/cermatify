import 'dart:convert';
import 'dart:typed_data';
import 'package:cermatify/app/data/models/chat_attachment.dart';
import 'package:cermatify/app/data/models/chat_model.dart';
import 'package:cermatify/app/modules/chat/views/chat_room_view.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

Uint8List pdf([int size = 30]) {
  final bytes = Uint8List(size);
  bytes.setRange(0, 5, utf8.encode('%PDF-'));
  return bytes;
}

void main() {
  test(
    'supported files are bounded, named safely and normalized before sending',
    () {
      final file = SelectedChatAttachment.validate(
        r'C:\private\Draft Proposal.PDF',
        pdf(),
      );
      expect(file.name, 'Draft Proposal.pdf');
      expect(file.mimeType, 'application/pdf');
      expect(
        SelectedChatAttachment.validate('full.pdf', pdf(716800)).bytes.length,
        716800,
      );
      for (final invalid in [
        () => SelectedChatAttachment.validate('large.pdf', pdf(716801)),
        () => SelectedChatAttachment.validate('empty.pdf', Uint8List(0)),
        () => SelectedChatAttachment.validate(
          'fake.pdf',
          Uint8List.fromList(utf8.encode('not a PDF')),
        ),
        () => SelectedChatAttachment.validate(
          'script.html',
          Uint8List.fromList(utf8.encode('<script>')),
        ),
        () => SelectedChatAttachment.validate('fake.png', pdf()),
        () => SelectedChatAttachment.validate(
          'binary.txt',
          Uint8List.fromList([0, 255]),
        ),
        () => SelectedChatAttachment.validate(
          'zip.docx',
          Uint8List.fromList([80, 75, 3, 4]),
        ),
      ]) {
        expect(invalid, throwsFormatException);
      }
      expect(
        SelectedChatAttachment.validate(
          'catatan.txt',
          Uint8List.fromList(utf8.encode('Revisi tujuan\n')),
        ).mimeType,
        'text/plain',
      );
      expect(
        SelectedChatAttachment.validate(
          'gambar.png',
          Uint8List.fromList([137, 80, 78, 71, 13, 10, 26, 10, 0]),
        ).mimeType,
        'image/png',
      );
      expect(
        SelectedChatAttachment.validate(
          'foto.jpg',
          Uint8List.fromList([255, 216, 255, 0]),
        ).mimeType,
        'image/jpeg',
      );
      expect(
        SelectedChatAttachment.validate(
          'proposal.docx',
          Uint8List.fromList([
            80,
            75,
            3,
            4,
            ...utf8.encode('[Content_Types].xml word/document.xml'),
          ]),
        ).mimeType,
        contains('wordprocessingml'),
      );
    },
  );

  test(
    'attachment metadata round-trips without bytes or public links; old text messages remain compatible',
    () {
      final info = SelectedChatAttachment.validate(
        'draft.pdf',
        pdf(),
      ).metadata('message-1');
      final message = ChatMessage(
        id: 'message-1',
        senderId: 'student',
        receiverId: 'mentor',
        message: 'Catatan review',
        timestamp: DateTime(2026),
        orderId: 'order',
        attachment: info,
      );
      final restored = ChatMessage.fromJson(message.toJson());
      expect(restored.attachment!.toJson(), info.toJson());
      expect(restored.orderId, 'order');
      expect(message.toJson().toString(), isNot(contains('bytes')));
      expect(message.toJson().toString(), isNot(contains('https://')));
      final old = Map<String, dynamic>.from(message.toJson())
        ..remove('attachment');
      expect(ChatMessage.fromJson(old).attachment, isNull);
    },
  );

  for (final width in [320.0, 700.0, 1100.0]) {
    testWidgets(
      'select/remove file and send remain usable at $width with a keyboard',
      (tester) async {
        tester.view.physicalSize = Size(width, 740);
        tester.view.devicePixelRatio = 1;
        tester.view.viewInsets = const FakeViewPadding(bottom: 300);
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        addTearDown(tester.view.resetViewInsets);
        final text = TextEditingController();
        final focus = FocusNode();
        addTearDown(text.dispose);
        addTearDown(focus.dispose);
        var picks = 0, removes = 0, sends = 0;
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: Column(
                children: [
                  const Expanded(child: SizedBox()),
                  ChatMessageComposer(
                    textController: text,
                    focusNode: focus,
                    compact: width < 600,
                    isSending: false,
                    attachment: SelectedChatAttachment.validate(
                      '${'draft'.padRight(100, 'a')}.pdf',
                      pdf(),
                    ),
                    onAttach: () => picks++,
                    onRemoveAttachment: () => removes++,
                    onSend: () => sends++,
                  ),
                ],
              ),
            ),
          ),
        );
        await tester.tap(find.byKey(const Key('attach-chat-file')));
        await tester.tap(find.byKey(const Key('remove-chat-attachment')));
        await tester.tap(find.byKey(const Key('send-chat-button')));
        expect([picks, removes, sends], [1, 1, 1]);
        expect(
          tester.getRect(find.byKey(const Key('send-chat-button'))).bottom,
          lessThanOrEqualTo(440),
        );
        expect(tester.takeException(), isNull);
      },
    );
  }

  for (final width in [160.0, 320.0, 700.0]) {
    testWidgets(
      'private file card fits $width and downloads only on explicit tap',
      (tester) async {
        var downloads = 0;
        final message = ChatMessage(
          id: 'file',
          senderId: 'student',
          receiverId: 'mentor',
          message: '',
          timestamp: DateTime(2026),
          attachment: SelectedChatAttachment.validate(
            'proposal dengan nama panjang.pdf',
            pdf(),
          ).metadata('file'),
        );
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: SizedBox(
                width: width,
                child: ChatMessageBubble(
                  message: message,
                  isMine: true,
                  partnerName: 'Mentor Pilihan',
                  onDownload: () => downloads++,
                ),
              ),
            ),
          ),
        );
        expect(downloads, 0);
        expect(find.textContaining('Lampiran privat'), findsOneWidget);
        await tester.tap(
          find.byKey(const ValueKey('download-chat-attachment-file')),
        );
        expect(downloads, 1);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
