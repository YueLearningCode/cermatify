import 'dart:math';
import 'package:flutter/material.dart';
import '../../../data/services/temporary_attachment_api.dart';

class AttachmentExtensionsDialog extends StatefulWidget {
  const AttachmentExtensionsDialog({super.key});
  @override
  State<AttachmentExtensionsDialog> createState() =>
      _AttachmentExtensionsDialogState();
}

class _AttachmentExtensionsDialogState
    extends State<AttachmentExtensionsDialog> {
  final _api = TemporaryAttachmentApi();
  late Future<List<Map<String, dynamic>>> _items;
  String? _busy;
  String? _error;
  @override
  void initState() {
    super.initState();
    _items = _api.extensions();
  }

  void _reload() => setState(() {
    _error = null;
    _items = _api.extensions();
  });
  Future<void> _decide(String id, bool approve) async {
    setState(() {
      _busy = id;
      _error = null;
    });
    try {
      await _api.decide(id, approve);
      if (mounted) _reload();
    } on TemporaryAttachmentException catch (error) {
      if (mounted) {
        setState(() {
          _error = error.message;
          _items = _api.extensions();
        });
      }
    } finally {
      if (mounted) setState(() => _busy = null);
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Perpanjangan lampiran'),
    content: SizedBox(
      width: 600,
      height: min(550, MediaQuery.sizeOf(context).height * .6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Persetujuan mereset masa simpan file aktif menjadi 48 jam dari sekarang. File kedaluwarsa tidak dipulihkan. Ini persetujuan penyimpanan; durasi dan biaya layanan mengikuti order.',
          ),
          if (_error != null)
            Text(
              _error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          const SizedBox(height: 12),
          Expanded(
            child: FutureBuilder<List<Map<String, dynamic>>>(
              future: _items,
              builder: (context, snapshot) {
                if (snapshot.hasError) {
                  return Center(
                    child: TextButton(
                      onPressed: _reload,
                      child: const Text('Muat ulang permintaan'),
                    ),
                  );
                }
                if (!snapshot.hasData) {
                  return const Center(child: CircularProgressIndicator());
                }
                if (snapshot.data!.isEmpty) {
                  return const Center(
                    child: Text('Belum ada permintaan menunggu.'),
                  );
                }
                return ListView(
                  children: snapshot.data!
                      .map(
                        (item) => Card(
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Order #${item['orderId']}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                Text('Mahasiswa: ${item['studentName']}'),
                                Text('Mentor: ${item['mentorName']}'),
                                Text('${item['serviceName']}'),
                                Wrap(
                                  spacing: 8,
                                  children: [
                                    TextButton(
                                      onPressed: _busy != null
                                          ? null
                                          : () => _decide(
                                              item['id'] as String,
                                              false,
                                            ),
                                      child: const Text('Tolak'),
                                    ),
                                    FilledButton(
                                      onPressed: _busy != null
                                          ? null
                                          : () => _decide(
                                              item['id'] as String,
                                              true,
                                            ),
                                      child: Text(
                                        _busy == item['id']
                                            ? 'Menyimpan...'
                                            : 'Setujui 48 jam',
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                      )
                      .toList(),
                );
              },
            ),
          ),
        ],
      ),
    ),
    actions: [
      TextButton(
        onPressed: _busy != null ? null : _reload,
        child: const Text('Segarkan'),
      ),
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Tutup'),
      ),
    ],
  );
}
