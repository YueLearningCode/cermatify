import 'package:flutter/material.dart';
import 'mentoring_pilot_models.dart';

typedef PilotSubmit = Future<bool> Function(Map<String, dynamic> values);

InputDecoration pilotInput(String label) => InputDecoration(
  labelText: label,
  border: const OutlineInputBorder(),
  alignLabelWithHint: true,
);

class PilotFormShell extends StatelessWidget {
  const PilotFormShell({
    super.key,
    required this.title,
    required this.children,
  });
  final String title;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Dialog(
    insetPadding: const EdgeInsets.all(16),
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 580),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 16),
            ...children,
          ],
        ),
      ),
    ),
  );
}

class PilotBriefForm extends StatefulWidget {
  const PilotBriefForm({
    super.key,
    required this.mentor,
    required this.service,
    required this.slots,
    required this.submit,
  });
  final Map<String, dynamic> mentor, service;
  final List<Map<String, dynamic>> slots;
  final PilotSubmit submit;
  @override
  State<PilotBriefForm> createState() => _PilotBriefFormState();
}

class _PilotBriefFormState extends State<PilotBriefForm> {
  final _form = GlobalKey<FormState>();
  final _target = TextEditingController(),
      _obstacle = TextEditingController(),
      _deadline = TextEditingController();
  String? _slot;
  bool _draft = false, _busy = false;
  @override
  void dispose() {
    _target.dispose();
    _obstacle.dispose();
    _deadline.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    setState(() => _busy = true);
    final ok = await widget.submit({
      'slotId': _slot,
      'serviceId': widget.service['id'],
      'target': _target.text.trim(),
      'obstacle': _obstacle.text.trim(),
      'deadlineMs': pilotParseWib(_deadline.text, dateOnly: true),
      'bringsDraft': _draft,
    });
    if (!mounted) return;
    if (ok) {
      Navigator.of(context).pop(true);
    } else {
      setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => PilotFormShell(
    title: 'Brief Review Proposal Lomba',
    children: [
      Text('${widget.mentor['name']} · ${widget.service['name']}'),
      const SizedBox(height: 8),
      const Text(
        '30 menit: sepakati satu target, review bagian prioritas, lalu tentukan langkah revisi. Mentor memberi arahan; penulisan tetap tanggung jawab mahasiswa.',
      ),
      const SizedBox(height: 16),
      Form(
        key: _form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              key: const Key('pilot-slot'),
              initialValue: _slot,
              isExpanded: true,
              decoration: pilotInput('Slot mentor (WIB)'),
              items: widget.slots
                  .map(
                    (s) => DropdownMenuItem(
                      value: s['id'] as String,
                      child: Text(pilotDate((s['startAtMs'] as num).toInt())),
                    ),
                  )
                  .toList(),
              onChanged: _busy
                  ? null
                  : (value) => setState(() => _slot = value),
              validator: (v) => v == null ? 'Pilih satu slot.' : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              key: const Key('pilot-target'),
              controller: _target,
              maxLength: 500,
              maxLines: 2,
              decoration: pilotInput('Target sesi'),
              validator: (v) => (v ?? '').trim().isEmpty
                  ? 'Tulis satu target yang ingin dicapai.'
                  : null,
            ),
            const SizedBox(height: 8),
            TextFormField(
              key: const Key('pilot-obstacle'),
              controller: _obstacle,
              maxLength: 1000,
              maxLines: 3,
              decoration: pilotInput('Kendala / bagian yang ingin direview'),
              validator: (v) =>
                  (v ?? '').trim().isEmpty ? 'Jelaskan kendala utama.' : null,
            ),
            const SizedBox(height: 8),
            TextFormField(
              key: const Key('pilot-deadline'),
              controller: _deadline,
              decoration: pilotInput('Tenggat proposal (YYYY-MM-DD, WIB)'),
              validator: (v) {
                final ms = pilotParseWib(v ?? '', dateOnly: true);
                return ms == null || ms <= DateTime.now().millisecondsSinceEpoch
                    ? 'Isi tanggal mendatang, contoh 2030-01-10.'
                    : null;
              },
            ),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Saya akan membawa draft saat sesi (opsional)'),
              value: _draft,
              onChanged: _busy
                  ? null
                  : (v) => setState(() => _draft = v ?? false),
            ),
            const Text(
              'Pilot tidak mengunggah draft. Siapkan bagian yang relevan dan bagikan seperlunya saat Meet. Jangan menempelkan seluruh proposal pada brief.',
            ),
            const SizedBox(height: 16),
            FilledButton(
              key: const Key('pilot-request-submit'),
              onPressed: _busy ? null : _submit,
              child: Text(_busy ? 'Mengirim...' : 'Kirim permintaan booking'),
            ),
          ],
        ),
      ),
    ],
  );
}

class PilotOutcomeForm extends StatefulWidget {
  const PilotOutcomeForm({super.key, required this.submit});
  final PilotSubmit submit;
  @override
  State<PilotOutcomeForm> createState() => _PilotOutcomeFormState();
}

class _PilotOutcomeFormState extends State<PilotOutcomeForm> {
  final _form = GlobalKey<FormState>();
  final _summary = TextEditingController();
  final _steps = [TextEditingController()],
      _deadlines = [TextEditingController()];
  bool _busy = false;
  @override
  void dispose() {
    _summary.dispose();
    for (final c in [..._steps, ..._deadlines]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    setState(() => _busy = true);
    final ok = await widget.submit({
      'summary': _summary.text.trim(),
      'steps': List.generate(
        _steps.length,
        (i) => {
          'instruction': _steps[i].text.trim(),
          'dueAtMs': pilotParseWib(_deadlines[i].text, dateOnly: true),
        },
      ),
    });
    if (!mounted) return;
    if (ok) {
      Navigator.of(context).pop(true);
    } else {
      setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => PilotFormShell(
    title: 'Ringkasan dan langkah revisi',
    children: [
      const Text(
        'Tulis arahan yang dapat dilakukan mahasiswa, bukan proposal pengganti. Setelah disimpan, ringkasan menjadi catatan bersama.',
      ),
      const SizedBox(height: 16),
      Form(
        key: _form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextFormField(
              key: const Key('pilot-summary'),
              controller: _summary,
              maxLength: 2000,
              maxLines: 3,
              decoration: pilotInput('Ringkasan hasil sesi'),
              validator: (v) =>
                  (v ?? '').trim().isEmpty ? 'Isi ringkasan hasil.' : null,
            ),
            for (var i = 0; i < _steps.length; i++) ...[
              const SizedBox(height: 12),
              TextFormField(
                key: Key('pilot-step-$i'),
                controller: _steps[i],
                maxLength: 700,
                maxLines: 2,
                decoration: pilotInput(
                  'Langkah revisi ${i + 1} (bagian → masalah → tindakan)',
                ),
                validator: (v) => (v ?? '').trim().isEmpty
                    ? 'Isi langkah yang dapat ditindaklanjuti.'
                    : null,
              ),
              TextFormField(
                key: Key('pilot-step-deadline-$i'),
                controller: _deadlines[i],
                decoration: pilotInput(
                  'Tenggat langkah ${i + 1} (YYYY-MM-DD, WIB)',
                ),
                validator: (v) {
                  final ms = pilotParseWib(v ?? '', dateOnly: true);
                  return ms == null ||
                          ms < DateTime.now().millisecondsSinceEpoch
                      ? 'Isi tenggat mendatang.'
                      : null;
                },
              ),
            ],
            if (_steps.length < 3)
              TextButton.icon(
                onPressed: _busy
                    ? null
                    : () => setState(() {
                        _steps.add(TextEditingController());
                        _deadlines.add(TextEditingController());
                      }),
                icon: const Icon(Icons.add),
                label: const Text('Tambah langkah (maksimal 3)'),
              ),
            const SizedBox(height: 16),
            FilledButton(
              key: const Key('pilot-outcome-submit'),
              onPressed: _busy ? null : _submit,
              child: Text(_busy ? 'Menyimpan...' : 'Simpan hasil sesi'),
            ),
          ],
        ),
      ),
    ],
  );
}

Future<void> pilotTextForm(
  BuildContext context, {
  required String title,
  required String label,
  required PilotSubmit submit,
  String initial = '',
  String field = 'reason',
  int maxLength = 2000,
}) async {
  await showDialog<void>(
    context: context,
    builder: (_) => _PilotTextForm(
      title: title,
      label: label,
      submit: submit,
      initial: initial,
      field: field,
      maxLength: maxLength,
    ),
  );
}

class _PilotTextForm extends StatefulWidget {
  const _PilotTextForm({
    required this.title,
    required this.label,
    required this.submit,
    required this.initial,
    required this.field,
    required this.maxLength,
  });
  final String title, label, initial, field;
  final int maxLength;
  final PilotSubmit submit;
  @override
  State<_PilotTextForm> createState() => _PilotTextFormState();
}

class _PilotTextFormState extends State<_PilotTextForm> {
  late final _input = TextEditingController(text: widget.initial);
  final _form = GlobalKey<FormState>();
  bool _busy = false;
  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PilotFormShell(
    title: widget.title,
    children: [
      Form(
        key: _form,
        child: TextFormField(
          key: const Key('pilot-dialog-input'),
          controller: _input,
          maxLength: widget.maxLength,
          maxLines: 3,
          decoration: pilotInput(widget.label),
          validator: (v) => (v ?? '').trim().isEmpty ? 'Lengkapi isian.' : null,
        ),
      ),
      const SizedBox(height: 16),
      FilledButton(
        key: const Key('pilot-dialog-submit'),
        onPressed: _busy
            ? null
            : () async {
                if (!_form.currentState!.validate()) return;
                setState(() => _busy = true);
                final ok = await widget.submit({
                  widget.field: _input.text.trim(),
                });
                if (!mounted) return;
                if (ok) {
                  Navigator.of(this.context).pop();
                } else {
                  setState(() => _busy = false);
                }
              },
        child: Text(_busy ? 'Menyimpan...' : 'Simpan'),
      ),
    ],
  );
}

class PilotFeedbackForm extends StatefulWidget {
  const PilotFeedbackForm({super.key, required this.submit});
  final PilotSubmit submit;
  @override
  State<PilotFeedbackForm> createState() => _PilotFeedbackFormState();
}

class _PilotFeedbackFormState extends State<PilotFeedbackForm> {
  final _comment = TextEditingController();
  int _score = 4;
  bool _busy = false;
  @override
  void dispose() {
    _comment.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PilotFormShell(
    title: 'Feedback privat',
    children: [
      const Text(
        'Nilai kegunaan sesi/kesiapan konteks. Jawaban hanya dapat dilihat Anda dan admin; tidak otomatis ditampilkan kepada pihak lain dan bukan rating publik.',
      ),
      const SizedBox(height: 16),
      DropdownButtonFormField<int>(
        initialValue: _score,
        decoration: pilotInput('Skor 1 (rendah) sampai 5 (tinggi)'),
        items: List.generate(
          5,
          (i) => DropdownMenuItem(value: i + 1, child: Text('${i + 1}')),
        ),
        onChanged: _busy ? null : (v) => _score = v ?? 4,
      ),
      const SizedBox(height: 16),
      TextField(
        key: const Key('pilot-feedback-comment'),
        controller: _comment,
        maxLength: 1000,
        maxLines: 3,
        decoration: pilotInput(
          'Apa yang membantu / perlu diperbaiki? (opsional)',
        ),
      ),
      const SizedBox(height: 16),
      FilledButton(
        key: const Key('pilot-feedback-submit'),
        onPressed: _busy
            ? null
            : () async {
                setState(() => _busy = true);
                final ok = await widget.submit({
                  'score': _score,
                  'comment': _comment.text.trim(),
                });
                if (!mounted) return;
                if (ok) {
                  Navigator.of(this.context).pop();
                } else {
                  setState(() => _busy = false);
                }
              },
        child: Text(_busy ? 'Menyimpan...' : 'Simpan feedback privat'),
      ),
    ],
  );
}
