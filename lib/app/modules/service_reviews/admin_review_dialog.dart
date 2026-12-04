import 'package:flutter/material.dart';
import 'service_review_form.dart';
import 'service_review_models.dart';
import 'service_review_repository.dart';

class AdminReviewDialog extends StatefulWidget {
  const AdminReviewDialog({super.key, required this.repository});
  final ServiceReviews repository;
  @override
  State<AdminReviewDialog> createState() => _AdminReviewDialogState();
}

class _AdminReviewDialogState extends State<AdminReviewDialog> {
  String _status = 'pending';
  int _limit = 50;
  late Stream<List<ServiceReview>> _stream;
  String? _busy, _error;
  @override
  void initState() {
    super.initState();
    _stream = widget.repository.watchAdmin(_status, limit: _limit);
  }

  void _filter(String value) {
    setState(() {
      _status = value;
      _limit = 50;
      _error = null;
      _stream = widget.repository.watchAdmin(value, limit: _limit);
    });
  }

  Future<void> _decide(ServiceReview review, bool publish) async {
    final note = TextEditingController();
    String? result;
    try {
      result = await showDialog<String>(
        context: context,
        builder: (context) => AlertDialog(
          title: Text(
            publish ? 'Tampilkan ulasan?' : 'Jangan tampilkan ulasan?',
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                publish
                    ? 'Nilai ${review.rating}/5, ulasan, dan nama publik akan dapat dibaca pengunjung landing page.'
                    : 'Salinan publik ditarik. Masukan asli tetap privat untuk pengguna dan admin.',
              ),
              TextField(
                controller: note,
                maxLength: 300,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Catatan untuk pengguna (opsional)',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Batal'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, note.text.trim()),
              child: Text(publish ? 'Tampilkan' : 'Simpan keputusan'),
            ),
          ],
        ),
      );
    } finally {
      note.dispose();
    }
    if (result == null || !mounted) return;
    setState(() {
      _busy = review.id;
      _error = null;
    });
    try {
      await widget.repository.moderate(review, publish: publish, note: result);
    } catch (error) {
      if (mounted) setState(() => _error = serviceReviewError(error));
    } finally {
      if (mounted) setState(() => _busy = null);
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Ulasan Cermatify'),
    content: SizedBox(
      width: 700,
      height: MediaQuery.sizeOf(context).height * .65,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Tinjau isi dan izin publikasi. Masukan privat tidak dapat dipublikasikan tanpa pilihan pengguna. Penilaian rendah tetap dapat disetujui.',
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            children: [
              for (final item in const [
                ('pending', 'Menunggu'),
                ('approved', 'Disetujui'),
                ('rejected', 'Tidak tampil'),
                ('private', 'Privat'),
              ])
                FilterChip(
                  label: Text(item.$2),
                  selected: _status == item.$1,
                  onSelected: _busy != null ? null : (_) => _filter(item.$1),
                ),
            ],
          ),
          if (_error != null)
            Text(
              _error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          const SizedBox(height: 8),
          Expanded(
            child: StreamBuilder<List<ServiceReview>>(
              stream: _stream,
              builder: (context, snapshot) {
                if (snapshot.hasError) {
                  return const Center(
                    child: Text(
                      'Daftar ulasan belum dapat dimuat. Tutup dan buka kembali untuk mencoba lagi.',
                    ),
                  );
                }
                if (!snapshot.hasData) {
                  return const Center(child: CircularProgressIndicator());
                }
                final reviews = snapshot.data!;
                if (reviews.isEmpty) {
                  return const Center(
                    child: Text('Belum ada ulasan pada filter ini.'),
                  );
                }
                return ListView(
                  children: [
                    for (final review in reviews)
                      Semantics(
                        container: true,
                        explicitChildNodes: true,
                        label: 'Ulasan order ${review.orderId}',
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  '${review.rating}/5 · ${review.publicConsent ? review.publicName : 'Masukan privat'}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                Text(
                                  'Order #${review.orderId.length > 8 ? review.orderId.substring(0, 8) : review.orderId}',
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  review.comment.isEmpty
                                      ? 'Tanpa komentar.'
                                      : review.comment,
                                ),
                                const SizedBox(height: 6),
                                Text(review.statusLabel),
                                if (review.publicConsent)
                                  Wrap(
                                    spacing: 8,
                                    children: [
                                      if (review.status != 'approved')
                                        FilledButton(
                                          onPressed: _busy != null
                                              ? null
                                              : () => _decide(review, true),
                                          child: const Text(
                                            'Tinjau untuk publikasi',
                                          ),
                                        ),
                                      TextButton(
                                        onPressed: _busy != null
                                            ? null
                                            : () => _decide(review, false),
                                        child: Text(
                                          review.status == 'approved'
                                              ? 'Tarik dari landing'
                                              : 'Tidak ditampilkan',
                                        ),
                                      ),
                                    ],
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    if (reviews.length >= _limit)
                      TextButton(
                        onPressed: () => setState(() {
                          _limit += 50;
                          _stream = widget.repository.watchAdmin(
                            _status,
                            limit: _limit,
                          );
                        }),
                        child: const Text('Tampilkan 50 ulasan berikutnya'),
                      ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Tutup'),
      ),
    ],
  );
}
