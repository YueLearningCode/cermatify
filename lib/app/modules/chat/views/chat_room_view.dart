import 'package:cermatify/app/data/models/chat_model.dart';
import 'package:cermatify/app/data/models/chat_attachment.dart';
import 'package:cermatify/app/data/models/mentor_model.dart';
import 'package:cermatify/app/data/theme/app_colors.dart';
import 'package:cermatify/app/data/widgets/responsive_content.dart';
import 'package:cermatify/app/routes/app_pages.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';

import '../controllers/chat_controller.dart';
import '../../dashboard/controllers/dashboard_controller.dart';
import '../../../data/services/moderation_service.dart';
import 'chat_safety_controls.dart';

class ChatRoomView extends StatefulWidget {
  const ChatRoomView({
    super.key,
    required this.mentorId,
    this.mentor,
    this.orderId,
    this.partnerName,
  });

  /// Kept for compatibility with existing callers; this is the chat partner ID.
  final String mentorId;
  final Mentor? mentor;
  final String? orderId;
  final String? partnerName;

  @override
  State<ChatRoomView> createState() => _ChatRoomViewState();
}

class _ChatRoomViewState extends State<ChatRoomView>
    with WidgetsBindingObserver {
  ChatController get controller => Get.find<ChatController>();
  String get mentorId => widget.mentorId;
  Mentor? get mentor => widget.mentor;
  String? get orderId => widget.orderId;
  String? get partnerName => widget.partnerName;
  late final ModerationService _moderation;
  late final Stream<bool> _blocked;

  @override
  void initState() {
    super.initState();
    _moderation = ModerationService();
    _blocked = _moderation.watchBlocked(mentorId);
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) controller.loadMessages(mentorId, orderId: orderId);
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    controller.setRoomVisible(state == AppLifecycleState.resumed);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    if (Get.isRegistered<ChatController>()) controller.closeMessages();
    super.dispose();
  }

  String get _displayName {
    final resolved = controller.userNames[mentorId]?.trim();
    if (resolved?.isNotEmpty == true) return resolved!;
    if (mentor?.name.trim().isNotEmpty == true) return mentor!.name.trim();
    if (partnerName?.trim().isNotEmpty == true &&
        partnerName != 'Mentor Cermatify' &&
        partnerName != 'Mentor') {
      return partnerName!.trim();
    }
    return controller.getUserName(mentorId);
  }

  void _goBack() {
    if (controller.isAdmin) {
      Get.offNamed(Routes.CHAT);
      return;
    }
    if (Get.isRegistered<DashboardController>()) {
      Get.find<DashboardController>().changeTab(1);
      if (Get.key.currentState?.canPop() ?? false) {
        Get.back();
      } else {
        Get.offAllNamed(Routes.DASHBOARD);
      }
      return;
    }
    Get.offAllNamed(Routes.DASHBOARD, arguments: const {'initialTab': 1});
  }

  Future<void> _report([String messageId = '']) async {
    final id = _moderation.newReportId();
    final sent = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => ChatReportDialog(
        submit: (reason, details) => _moderation.report(
          id: id,
          targetId: mentorId,
          roomId: controller.buildRoomId(mentorId, orderId: orderId),
          messageId: messageId,
          reason: reason,
          details: details,
        ),
      ),
    );
    if (sent == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Laporan diterima untuk ditinjau admin.')),
      );
    }
  }

  Future<void> _changeBlock(bool blocked) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(blocked ? 'Buka blokir pengguna?' : 'Blokir pengguna ini?'),
        content: Text(
          blocked
              ? 'Pesan dapat dikirim kembali jika kedua akun aktif dan tidak ada blokir lain.'
              : 'Pesan baru di antara Anda dan pengguna ini akan dihentikan di semua percakapan. Riwayat tetap tersedia untuk pelaporan. Pesanan atau pengembalian dana tidak otomatis dibatalkan; hubungi bantuan untuk penyelesaiannya.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(blocked ? 'Buka blokir' : 'Blokir'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await _moderation.setBlocked(mentorId, !blocked);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Perubahan blokir belum tersimpan. Silakan coba lagi.',
            ),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final compact = MediaQuery.sizeOf(context).width < 600;

    return Scaffold(
      backgroundColor: AppColors.background,
      resizeToAvoidBottomInset: true,
      body: SafeArea(
        child: ResponsiveContent(
          maxWidth: 1160,
          child: Padding(
            padding: EdgeInsets.all(compact ? 0 : 20),
            child: Container(
              clipBehavior: Clip.antiAlias,
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(compact ? 0 : 28),
                border: compact ? null : Border.all(color: AppColors.border),
                boxShadow: compact
                    ? null
                    : [
                        BoxShadow(
                          color: AppColors.primaryColor.withValues(alpha: 0.08),
                          blurRadius: 26,
                          offset: const Offset(0, 10),
                        ),
                      ],
              ),
              child: Column(
                children: [
                  Obx(
                    () => ChatRoomHeader(
                      displayName: _displayName,
                      isAdmin: controller.isAdmin,
                      imageUrl: mentor?.image,
                      orderId: orderId,
                      onBack: _goBack,
                    ),
                  ),
                  Expanded(child: _buildMessages()),
                  Obx(
                    () => controller.temporaryAttachments
                        ? Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 6,
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Lampiran privat maksimal 50 MB. File terhapus setelah 48 jam; simpan salinan sebelum tenggat.',
                                  style: TextStyle(fontSize: 11),
                                ),
                                if (controller.canRequestAttachmentExtension)
                                  TextButton.icon(
                                    key: const Key(
                                      'request-attachment-extension',
                                    ),
                                    onPressed:
                                        controller.isRequestingExtension.value
                                        ? null
                                        : controller.requestAttachmentExtension,
                                    icon: const Icon(Icons.more_time, size: 16),
                                    label: Text(
                                      controller.isRequestingExtension.value
                                          ? 'Mengirim permintaan...'
                                          : 'Minta perpanjangan lampiran',
                                    ),
                                  ),
                              ],
                            ),
                          )
                        : const SizedBox.shrink(),
                  ),
                  Obx(
                    () => controller.readStatusError.value.isEmpty
                        ? const SizedBox.shrink()
                        : TextButton(
                            onPressed: controller.markMessagesRead,
                            child: Text(controller.readStatusError.value),
                          ),
                  ),
                  StreamBuilder<bool>(
                    stream: _blocked,
                    builder: (context, snapshot) => Column(
                      children: [
                        ChatSafetyControls(
                          blocked: snapshot.data == true,
                          onBlock: () => _changeBlock(snapshot.data == true),
                          onReport: _report,
                        ),
                        if (snapshot.hasError)
                          const Padding(
                            padding: EdgeInsets.all(12),
                            child: Text(
                              'Status keamanan chat belum dapat dimuat. Buka kembali percakapan untuk mencoba lagi.',
                            ),
                          )
                        else if (!snapshot.hasData)
                          const LinearProgressIndicator()
                        else if (snapshot.data == true)
                          const Padding(
                            padding: EdgeInsets.all(12),
                            child: Text(
                              'Pengguna diblokir. Buka blokir untuk melanjutkan percakapan.',
                            ),
                          )
                        else
                          _buildMessageComposer(compact),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildMessages() {
    return ColoredBox(
      color: AppColors.background,
      child: Obx(() {
        if (controller.isLoadingMessages.value) {
          return const Center(
            child: CircularProgressIndicator(color: AppColors.primaryColor),
          );
        }
        if (controller.messageLoadError.value.isNotEmpty) {
          return _ChatRoomErrorState(
            message: controller.messageLoadError.value,
            onRetry: () => controller.loadMessages(mentorId, orderId: orderId),
          );
        }
        if (controller.chatMessages.isEmpty) {
          return _ChatRoomEmptyState(
            partnerName: _displayName,
            isAdmin: controller.isAdmin,
          );
        }

        return ListView.builder(
          controller: controller.scrollController,
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 24),
          itemCount:
              controller.chatMessages.length +
              (controller.isTyping.value ? 1 : 0),
          itemBuilder: (context, index) {
            final messageIndex = index;
            if (messageIndex == controller.chatMessages.length) {
              return _TypingIndicator(isAdmin: controller.isAdmin);
            }
            final message = controller.chatMessages[messageIndex];
            final showDate =
                index == 0 ||
                DateUtils.dateOnly(
                      controller.chatMessages[index - 1].timestamp.toLocal(),
                    ) !=
                    DateUtils.dateOnly(message.timestamp.toLocal());
            return Column(
              children: [
                if (showDate) _TodaySeparator(date: message.timestamp),
                Obx(
                  () => ChatMessageBubble(
                    message: message,
                    isMine: message.senderId == controller.currentUserId,
                    partnerName: _displayName,
                    onDownload: message.attachment == null
                        ? null
                        : () => controller.downloadAttachment(message),
                    downloading: controller.downloadingAttachments.contains(
                      message.id,
                    ),
                    now: controller.attachmentNow.value,
                  ),
                ),
                if (message.senderId != controller.currentUserId)
                  Align(
                    alignment: Alignment.centerLeft,
                    child: TextButton.icon(
                      onPressed: () => _report(message.id),
                      icon: const Icon(Icons.flag_outlined, size: 16),
                      label: const Text('Laporkan pesan'),
                    ),
                  ),
              ],
            );
          },
        );
      }),
    );
  }

  Widget _buildMessageComposer(bool compact) => Obx(
    () => ChatMessageComposer(
      textController: controller.messageController,
      focusNode: controller.focusNode,
      compact: compact,
      isSending: controller.isSending.value,
      attachment: controller.selectedAttachment.value,
      isPickingAttachment: controller.isPickingAttachment.value,
      attachmentHint: controller.attachmentHint,
      uploadProgress: controller.attachmentUploadProgress.value,
      onAttach: controller.pickAttachment,
      onRemoveAttachment: () => controller.selectedAttachment.value = null,
      onSend: () => controller.sendMessage(mentorId, orderId: orderId),
    ),
  );
}

class ChatMessageComposer extends StatelessWidget {
  const ChatMessageComposer({
    super.key,
    required this.textController,
    required this.focusNode,
    required this.compact,
    required this.isSending,
    required this.onSend,
    this.attachment,
    this.isPickingAttachment = false,
    this.onAttach,
    this.onRemoveAttachment,
    this.attachmentHint = 'Lampiran privat (maksimal 700 KB)',
    this.uploadProgress,
  });
  final TextEditingController textController;
  final FocusNode focusNode;
  final bool compact;
  final bool isSending;
  final VoidCallback onSend;
  final SelectedChatAttachment? attachment;
  final bool isPickingAttachment;
  final VoidCallback? onAttach;
  final VoidCallback? onRemoveAttachment;
  final String attachmentHint;
  final double? uploadProgress;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(
        compact ? 12 : 18,
        12,
        compact ? 12 : 18,
        compact ? 12 : 16,
      ),
      decoration: const BoxDecoration(
        color: AppColors.surface,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (uploadProgress != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    uploadProgress! < 1
                        ? 'Mengunggah ${(uploadProgress! * 100).round()}%'
                        : 'Menyimpan lampiran secara privat...',
                    style: const TextStyle(fontSize: 11),
                  ),
                  const SizedBox(height: 4),
                  LinearProgressIndicator(
                    value: uploadProgress! < 1 ? uploadProgress : null,
                  ),
                ],
              ),
            ),
          if (attachment != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                children: [
                  const Icon(Icons.insert_drive_file_outlined, size: 20),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '${attachment!.name} · ${(attachment!.bytes.length / 1024).ceil()} KB',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  IconButton(
                    key: const Key('remove-chat-attachment'),
                    tooltip: 'Hapus lampiran',
                    onPressed: isSending ? null : onRemoveAttachment,
                    icon: const Icon(Icons.close, size: 20),
                  ),
                ],
              ),
            ),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              IconButton(
                key: const Key('attach-chat-file'),
                tooltip: attachmentHint,
                onPressed: isSending || isPickingAttachment ? null : onAttach,
                icon: isPickingAttachment
                    ? const SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.attach_file_rounded),
              ),
              const SizedBox(width: 4),
              Expanded(
                child: TextField(
                  key: const Key('chat-message-field'),
                  controller: textController,
                  focusNode: focusNode,
                  minLines: 1,
                  maxLines: 4,
                  textCapitalization: TextCapitalization.sentences,
                  onSubmitted: (_) => onSend(),
                  style: GoogleFonts.poppins(fontSize: 13),
                  decoration: InputDecoration(
                    hintText: 'Tulis pesan...',
                    hintStyle: GoogleFonts.poppins(
                      color: AppColors.textLight,
                      fontSize: 13,
                    ),
                    filled: true,
                    fillColor: AppColors.background,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(18),
                      borderSide: BorderSide.none,
                    ),
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              SizedBox(
                width: 48,
                height: 48,
                child: FilledButton(
                  key: const Key('send-chat-button'),
                  onPressed: isSending || isPickingAttachment
                      ? null
                      : () => onSend(),
                  style: FilledButton.styleFrom(
                    padding: EdgeInsets.zero,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  child: isSending
                      ? const SizedBox(
                          width: 19,
                          height: 19,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: AppColors.surface,
                          ),
                        )
                      : const Icon(
                          Icons.send_rounded,
                          size: 21,
                          semanticLabel: 'Kirim pesan',
                        ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class ChatRoomHeader extends StatelessWidget {
  const ChatRoomHeader({
    super.key,
    required this.displayName,
    required this.isAdmin,
    required this.onBack,
    this.imageUrl,
    this.orderId,
  });

  final String displayName;
  final bool isAdmin;
  final String? imageUrl;
  final String? orderId;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final initial = displayName.trim().isEmpty
        ? 'P'
        : displayName.trim()[0].toUpperCase();
    return LayoutBuilder(
      builder: (context, constraints) {
        final compact = constraints.maxWidth < 600;
        return Container(
          padding: EdgeInsets.symmetric(
            horizontal: compact ? 8 : 20,
            vertical: compact ? 12 : 16,
          ),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [
                AppColors.surface,
                AppColors.primaryLight.withValues(alpha: 0.18),
              ],
            ),
            border: const Border(bottom: BorderSide(color: AppColors.border)),
          ),
          child: Row(
            children: [
              SizedBox(
                width: compact ? 40 : 48,
                height: compact ? 40 : 48,
                child: IconButton(
                  key: const Key('chat-room-back-button'),
                  tooltip: 'Kembali',
                  padding: EdgeInsets.zero,
                  onPressed: onBack,
                  icon: const Icon(Icons.arrow_back_rounded),
                ),
              ),
              SizedBox(width: compact ? 3 : 6),
              CircleAvatar(
                radius: compact ? 19 : 24,
                backgroundColor: AppColors.checkoutButtonColor,
                backgroundImage: imageUrl?.isNotEmpty == true
                    ? NetworkImage(imageUrl!)
                    : null,
                child: imageUrl?.isNotEmpty == true
                    ? null
                    : Text(
                        initial,
                        style: GoogleFonts.poppins(
                          color: AppColors.primaryColor,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
              ),
              SizedBox(width: compact ? 9 : 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      displayName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(
                        color: AppColors.textPrimary,
                        fontSize: compact ? 14 : 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      isAdmin
                          ? 'Pengguna Cermatify'
                          : 'Percakapan pendampingan',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(
                        color: AppColors.textSecondary,
                        fontSize: 10,
                      ),
                    ),
                  ],
                ),
              ),
              if (!compact && orderId?.isNotEmpty == true)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 11,
                    vertical: 7,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.receipt_long_outlined,
                        size: 15,
                        color: AppColors.primaryColor,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        'Terkait order',
                        style: GoogleFonts.poppins(
                          color: AppColors.textSecondary,
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class ChatMessageBubble extends StatelessWidget {
  const ChatMessageBubble({
    super.key,
    required this.message,
    required this.isMine,
    required this.partnerName,
    this.onDownload,
    this.downloading = false,
    this.now,
  });

  final ChatMessage message;
  final bool isMine;
  final String partnerName;
  final VoidCallback? onDownload;
  final bool downloading;
  final DateTime? now;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final maxBubbleWidth =
            (constraints.maxWidth * (constraints.maxWidth < 600 ? 0.85 : 0.72))
                .clamp(0, 620);
        return Align(
          alignment: isMine ? Alignment.centerRight : Alignment.centerLeft,
          child: Container(
            constraints: BoxConstraints(maxWidth: maxBubbleWidth.toDouble()),
            margin: const EdgeInsets.only(bottom: 9),
            padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11),
            decoration: BoxDecoration(
              color: isMine ? AppColors.primaryColor : AppColors.surface,
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(18),
                topRight: const Radius.circular(18),
                bottomLeft: Radius.circular(isMine ? 18 : 5),
                bottomRight: Radius.circular(isMine ? 5 : 18),
              ),
              border: isMine ? null : Border.all(color: AppColors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (message.attachment != null)
                  ChatAttachmentCard(
                    attachment: message.attachment!,
                    isMine: isMine,
                    onDownload: onDownload,
                    downloading: downloading,
                    now: now,
                  ),
                if (message.message.isNotEmpty)
                  Text(
                    message.message,
                    style: GoogleFonts.poppins(
                      color: isMine ? AppColors.surface : AppColors.textPrimary,
                      fontSize: 13,
                      height: 1.45,
                    ),
                  ),
                const SizedBox(height: 5),
                Text(
                  DateFormat('HH:mm').format(message.timestamp.toLocal()),
                  style: GoogleFonts.poppins(
                    color: isMine
                        ? AppColors.surface.withValues(alpha: 0.76)
                        : AppColors.textLight,
                    fontSize: 9,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class ChatAttachmentCard extends StatelessWidget {
  const ChatAttachmentCard({
    super.key,
    required this.attachment,
    required this.isMine,
    this.onDownload,
    this.downloading = false,
    this.now,
  });
  final ChatAttachment attachment;
  final bool isMine;
  final VoidCallback? onDownload;
  final bool downloading;
  final DateTime? now;

  @override
  Widget build(BuildContext context) {
    final color = isMine ? Colors.white : AppColors.textPrimary;
    final expired = attachment.expiredAt(now ?? DateTime.now());
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.insert_drive_file_outlined, color: color, size: 25),
          const SizedBox(height: 4),
          Text(
            attachment.name,
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(color: color, fontWeight: FontWeight.w600),
          ),
          Text(
            '${(attachment.sizeBytes / 1024).ceil()} KB · Lampiran privat',
            style: TextStyle(color: color, fontSize: 10),
          ),
          if (attachment.isTemporary)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                expired
                    ? 'Kedaluwarsa · file tidak dapat diunduh lagi'
                    : 'Tersedia hingga ${DateFormat('d MMM HH:mm', 'id_ID').format(attachment.expiresAt!.toUtc().add(const Duration(hours: 7)))} WIB',
                style: TextStyle(color: color, fontSize: 10),
              ),
            ),
          TextButton.icon(
            key: ValueKey('download-chat-attachment-${attachment.id}'),
            style: TextButton.styleFrom(
              foregroundColor: color,
              padding: EdgeInsets.zero,
              alignment: Alignment.centerLeft,
            ),
            onPressed: downloading || expired ? null : onDownload,
            icon: downloading
                ? SizedBox(
                    width: 15,
                    height: 15,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: color,
                    ),
                  )
                : const Icon(Icons.download_outlined, size: 18),
            label: Text(
              expired
                  ? 'Kedaluwarsa'
                  : downloading
                  ? 'Mengunduh...'
                  : 'Unduh',
            ),
          ),
        ],
      ),
    );
  }
}

class _TodaySeparator extends StatelessWidget {
  const _TodaySeparator({required this.date});
  final DateTime date;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Container(
        margin: const EdgeInsets.only(bottom: 18),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.border),
        ),
        child: Text(
          DateUtils.isSameDay(date.toLocal(), DateTime.now())
              ? 'Hari ini'
              : DateFormat('dd/MM/yyyy').format(date.toLocal()),
          style: GoogleFonts.poppins(
            color: AppColors.textSecondary,
            fontSize: 10,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
  }
}

class _TypingIndicator extends StatelessWidget {
  const _TypingIndicator({required this.isAdmin});

  final bool isAdmin;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 9),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.border),
        ),
        child: Text(
          isAdmin ? 'Pengguna sedang mengetik...' : 'Sedang mengetik...',
          style: GoogleFonts.poppins(
            color: AppColors.textSecondary,
            fontSize: 11,
          ),
        ),
      ),
    );
  }
}

class _ChatRoomEmptyState extends StatelessWidget {
  const _ChatRoomEmptyState({required this.partnerName, required this.isAdmin});

  final String partnerName;
  final bool isAdmin;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 68,
              height: 68,
              decoration: BoxDecoration(
                color: AppColors.checkoutButtonColor,
                borderRadius: BorderRadius.circular(22),
              ),
              child: const Icon(
                Icons.waving_hand_outlined,
                size: 30,
                color: AppColors.primaryColor,
              ),
            ),
            const SizedBox(height: 17),
            Text(
              'Mulai percakapan',
              style: GoogleFonts.poppins(
                color: AppColors.textPrimary,
                fontSize: 18,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 7),
            Text(
              isAdmin
                  ? 'Kirim pesan pertama kepada $partnerName.'
                  : 'Belum ada pesan dalam percakapan ini.',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(
                color: AppColors.textSecondary,
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ChatRoomErrorState extends StatelessWidget {
  const _ChatRoomErrorState({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(
            Icons.cloud_off_outlined,
            size: 42,
            color: AppColors.textLight,
          ),
          const SizedBox(height: 12),
          Text(message, style: GoogleFonts.poppins()),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh_rounded),
            label: const Text('Coba lagi'),
          ),
        ],
      ),
    );
  }
}
