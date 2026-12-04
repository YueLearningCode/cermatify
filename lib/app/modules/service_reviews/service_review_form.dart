import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'service_review_models.dart';
import 'service_review_repository.dart';

String serviceReviewError(Object error) {
  if (error is FormatException) return error.message;
  if (error is StateError) return error.message.toString();
  if (error is FirebaseException && error.code == 'permission-denied') {
    return 'Akses ulasan ditolak. Periksa pemilik/status order dan pastikan Anda memakai mode uji yang sesuai.';
  }
  return 'Ulasan belum dapat diproses. Periksa koneksi lalu coba lagi.';
}

Future<void> showServiceReviewForm(
  BuildContext context,
  String orderId, {
  ServiceReviews? repository,
}) => showDialog<void>(
  context: context,
  barrierDismissible: false,
  builder: (_) => ServiceReviewForm(
    orderId: orderId,
    repository: repository ?? ServiceReviewRepository(),
  ),
);

class ServiceReviewForm extends StatefulWidget {
  const ServiceReviewForm({
    super.key,
    required this.orderId,
    required this.repository,
  });
  final String orderId;
  final ServiceReviews repository;
  @override
  State<ServiceReviewForm> createState() => _ServiceReviewFormState();
}

class _ServiceReviewFormState extends State<ServiceReviewForm> {
  final _comment = TextEditingController(), _name = TextEditingController();
  ServiceReview? _review;
  int _rating = 0;
  bool _consent = false, _loading = true, _busy = false;
  String? _error, _success;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final value = await widget.repository.readForOrder(widget.orderId);
      if (!mounted) return;
      setState(() {
        _review = value;
        _rating = value?.rating ?? 0;
        _consent = value?.publicConsent ?? false;
        _comment.text = value?.comment ?? '';
        _name.text = value?.publicName ?? '';
        _loading = false;
      });
    } catch (error) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = serviceReviewError(error);
        });
      }
    }
  }

  @override
  void dispose() {
    _comment.dispose();
    _name.dispose();
    super.dispose();
  }

  Future<void> _submit({bool withdraw = false}) async {
    setState(() {
      _busy = true;
      _error = null;
      _success = null;
    });
    try {
      if (withdraw) {
        await widget.repository.withdraw(_review!);
      } else {
        validateServiceReview(
          rating: _rating,
          comment: _comment.text.trim(),
          publicConsent: _consent,
          publicName: _name.text.trim(),
        );
        await widget.repository.save(
          orderId: widget.orderId,
          rating: _rating,
          comment: _comment.text,
          publicConsent: _consent,
          publicName: _name.text,
          expectedRevision: _review?.revision ?? 0,
        );
      }
      await _load();
      if (mounted) {
        setState(
          () => _success = withdraw
              ? 'Izin publikasi ditarik. Salinan publik telah dihapus.'
              : 'Ulasan tersimpan. ${_review?.statusLabel ?? ''}',
        );
      }
    } catch (error) {
      if (mounted) setState(() => _error = serviceReviewError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Ulasan pengalaman Cermatify'),
    content: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 560),
      child: SingleChildScrollView(
        child: _loading
            ? const Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator()),
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Bagaimana pengalaman Anda menggunakan layanan Cermatify pada order ini? Nilai dan masukan disimpan privat kecuali Anda memberi izin tampil.',
                  ),
                  if (_review != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text(
                        _review!.statusLabel,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ),
                  if (_review?.moderationNote.isNotEmpty == true)
                    Text('Catatan admin: ${_review!.moderationNote}'),
                  const SizedBox(height: 12),
                  Wrap(
                    children: [
                      for (var score = 1; score <= 5; score++)
                        IconButton(
                          key: ValueKey('service-review-star-$score'),
                          tooltip: 'Beri $score bintang',
                          onPressed: _busy
                              ? null
                              : () => setState(() => _rating = score),
                          icon: Icon(
                            score <= _rating
                                ? Icons.star_rounded
                                : Icons.star_border_rounded,
                            color: Colors.orange,
                          ),
                        ),
                    ],
                  ),
                  Text(
                    _rating == 0
                        ? 'Pilih nilai 1–5'
                        : 'Nilai pengalaman: $_rating/5',
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    key: const Key('service-review-comment'),
                    controller: _comment,
                    enabled: !_busy,
                    maxLength: 600,
                    minLines: 3,
                    maxLines: 6,
                    decoration: const InputDecoration(
                      labelText: 'Ceritakan pengalamanmu',
                      hintText:
                          'Apa yang membantu dan apa yang bisa kami perbaiki?',
                    ),
                  ),
                  CheckboxListTile(
                    key: const Key('service-review-consent'),
                    contentPadding: EdgeInsets.zero,
                    value: _consent,
                    onChanged: _busy
                        ? null
                        : (value) => setState(() => _consent = value ?? false),
                    controlAffinity: ListTileControlAffinity.leading,
                    title: const Text(
                      'Saya mengizinkan nilai, ulasan, dan nama publik ditampilkan di landing page Cermatify setelah ditinjau admin.',
                    ),
                  ),
                  if (_consent) ...[
                    TextField(
                      key: const Key('service-review-public-name'),
                      controller: _name,
                      enabled: !_busy,
                      maxLength: 60,
                      decoration: const InputDecoration(
                        labelText: 'Nama publik',
                        hintText: 'Nama singkat atau nama samaran',
                      ),
                    ),
                    const Text(
                      'Untuk publikasi, isi ulasan minimal 20 karakter. Email, nomor telepon, dan identitas order tidak ikut ditampilkan. Jangan tulis data pribadi atau isi proposal.',
                      style: TextStyle(fontSize: 12),
                    ),
                  ],
                  if (_review?.publicConsent == true) ...[
                    const SizedBox(height: 8),
                    const Text(
                      'Perubahan ulasan menarik versi publik lama dan memerlukan tinjauan admin kembali.',
                      style: TextStyle(fontSize: 12),
                    ),
                    TextButton(
                      onPressed: _busy ? null : () => _submit(withdraw: true),
                      child: const Text('Tarik izin publikasi'),
                    ),
                  ],
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        _error!,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  if (_success != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        _success!,
                        key: const Key('service-review-success'),
                      ),
                    ),
                ],
              ),
      ),
    ),
    actions: [
      TextButton(
        onPressed: _busy ? null : () => Navigator.pop(context),
        child: const Text('Tutup'),
      ),
      FilledButton(
        key: const Key('service-review-save'),
        onPressed: _loading || _busy ? null : () => _submit(),
        child: Text(
          _busy
              ? 'Menyimpan...'
              : _review == null
              ? 'Kirim ulasan'
              : 'Perbarui ulasan',
        ),
      ),
    ],
  );
}
