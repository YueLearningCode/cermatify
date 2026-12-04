import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/services/mentoring_pilot_config.dart';
import '../../data/theme/app_colors.dart';
import '../../routes/app_pages.dart';
import 'mentoring_pilot_models.dart';
import 'mentoring_pilot_repository.dart';
import 'pilot_forms.dart';

class MentoringPilotView extends StatefulWidget {
  const MentoringPilotView({super.key, this.repository, this.initialServiceId});
  final MentoringPilotRepository? repository;
  final String? initialServiceId;
  @override
  State<MentoringPilotView> createState() => _MentoringPilotViewState();
}

class _MentoringPilotViewState extends State<MentoringPilotView> {
  late final _repo = widget.repository ?? FirebaseMentoringPilotRepository();
  PilotSnapshot? _data;
  String? _error, _serviceId;
  bool _busy = false;
  bool get _allowed =>
      widget.repository != null || MentoringPilotConfig.available;
  @override
  void initState() {
    super.initState();
    _serviceId = widget.initialServiceId;
    if (_allowed) _load();
  }

  Future<void> _load() async {
    try {
      final data = await _repo.load();
      if (!mounted) return;
      setState(() {
        _data = data;
        _error = null;
        if (!data.services.any((s) => s['id'] == _serviceId)) {
          _serviceId = data.services.firstOrNull?['id'] as String?;
        }
      });
    } catch (_) {
      if (mounted) {
        setState(
          () => _error =
              'Data pilot belum dapat dimuat. Periksa emulator dan akun Anda.',
        );
      }
    }
  }

  void _notice(String text) {
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
    }
  }

  Future<bool> _act(String action, Map<String, dynamic> values) async {
    if (_busy) return false;
    setState(() => _busy = true);
    try {
      await _repo.act(action, values);
      await _load();
      _notice('Perubahan tersimpan.');
      return true;
    } catch (error) {
      _notice(
        error is FirebaseFunctionsException
            ? error.message ?? 'Permintaan belum tersimpan.'
            : 'Permintaan belum tersimpan. Muat ulang dan coba lagi.',
      );
      return false;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Widget _heading(String title) => Padding(
    padding: const EdgeInsets.only(top: 24, bottom: 12),
    child: Text(title, style: Theme.of(context).textTheme.titleLarge),
  );
  List<Map<String, dynamic>> _slotsFor(String mentorId) =>
      (_data?.slots ?? [])
          .where(
            (s) =>
                s['mentorId'] == mentorId &&
                s['active'] == true &&
                s['reserved'] != true &&
                (s['startAtMs'] as num) > DateTime.now().millisecondsSinceEpoch,
          )
          .toList()
        ..sort(
          (a, b) => (a['startAtMs'] as num).compareTo(b['startAtMs'] as num),
        );
  Future<void> _book(
    Map<String, dynamic> mentor,
    Map<String, dynamic> service,
  ) async {
    final slots = _slotsFor(mentor['id'] as String);
    if (slots.isEmpty) {
      _notice('Mentor belum menyediakan slot yang tersedia.');
      return;
    }
    await showDialog<bool>(
      context: context,
      builder: (_) => PilotBriefForm(
        mentor: mentor,
        service: service,
        slots: slots,
        submit: (v) => _act('request', v),
      ),
    );
  }

  Future<void> _textAction(
    PilotBooking b,
    String action,
    String title,
    String label, {
    String field = 'reason',
    String initial = '',
  }) => pilotTextForm(
    context,
    title: title,
    label: label,
    field: field,
    initial: initial,
    maxLength: action == 'report'
        ? 1500
        : action == 'savePreparation'
        ? 2000
        : 500,
    submit: (v) => _act(action, {'bookingId': b.id, ...v}),
  );

  @override
  Widget build(BuildContext context) {
    if (!_allowed) {
      return const Scaffold(
        body: Center(
          child: Text(
            'Pilot belum aktif. Gunakan lingkungan pengembangan lokal.',
          ),
        ),
      );
    }
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Review Proposal Lomba'),
        actions: [
          IconButton(
            tooltip: 'Muat ulang pilot',
            onPressed: _busy ? null : _load,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1000),
            child: _data == null
                ? Center(
                    child: _error == null
                        ? const CircularProgressIndicator()
                        : Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(_error!),
                              TextButton(
                                onPressed: _load,
                                child: const Text('Coba lagi'),
                              ),
                            ],
                          ),
                  )
                : RefreshIndicator(
                    onRefresh: _load,
                    child: ListView(
                      padding: const EdgeInsets.all(20),
                      children: [
                        Container(
                          padding: const EdgeInsets.all(18),
                          decoration: BoxDecoration(
                            color: AppColors.primary.withValues(alpha: .08),
                            borderRadius: BorderRadius.circular(18),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Pilot lokal · 30 menit · ${pilotRoleLabel(_data!.role)}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const SizedBox(height: 8),
                              const Text(
                                'Hasil sesi: satu target yang jelas, feedback pada bagian prioritas, dan 1–3 langkah revisi. Mentor memberi arahan, bukan menulis proposal.',
                              ),
                              const SizedBox(height: 8),
                              const Text(
                                'Agenda 5–20–5: 5 menit sepakati target · 20 menit review · 5 menit sepakati revisi.',
                              ),
                            ],
                          ),
                        ),
                        if (_error != null)
                          Text(
                            _error!,
                            style: const TextStyle(color: Colors.red),
                          ),
                        if (_busy) const LinearProgressIndicator(),
                        if (_data!.role == 'customer') ..._studentSelection(),
                        if (_data!.role == 'mentor') ..._availability(),
                        if (_data!.role == 'admin') ..._adminOverview(),
                        _heading(
                          _data!.role == 'admin'
                              ? 'Agenda seluruh sesi pilot'
                              : 'Agenda dan riwayat sesi',
                        ),
                        if (_data!.bookings.isEmpty)
                          const Padding(
                            padding: EdgeInsets.all(16),
                            child: Text('Belum ada permintaan sesi.'),
                          ),
                        for (final booking in _data!.bookings)
                          _bookingCard(booking),
                      ],
                    ),
                  ),
          ),
        ),
      ),
    );
  }

  List<Widget> _studentSelection() {
    final service = _data!.services
        .where((s) => s['id'] == _serviceId)
        .firstOrNull;
    final mentors = _data!.mentors.where(
      (m) => (m['serviceIds'] as List? ?? []).contains(_serviceId),
    );
    return [
      _heading('Pilih mentor untuk review'),
      const Text(
        'Kategori/cabang memakai katalog Cermat Competition yang sudah ada. Tidak perlu mengisi nama lomba kembali.',
      ),
      const SizedBox(height: 12),
      DropdownButtonFormField<String>(
        key: const Key('pilot-service'),
        initialValue: _serviceId,
        isExpanded: true,
        decoration: pilotInput('Cabang / layanan yang dipilih'),
        items: _data!.services
            .map(
              (s) => DropdownMenuItem(
                value: s['id'] as String,
                child: Text(
                  '${s['name']} — ${s['categoryName']}',
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            )
            .toList(),
        onChanged: _busy ? null : (v) => setState(() => _serviceId = v),
      ),
      const SizedBox(height: 12),
      if (mentors.isEmpty)
        const Text('Belum ada mentor terverifikasi untuk pilihan ini.'),
      for (final mentor in mentors)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  mentor['name'] as String,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Text('${mentor['major']} · ${mentor['campus']}'),
                if ((mentor['bio'] as String).isNotEmpty)
                  Text(mentor['bio'] as String),
                Text(
                  'Keahlian: ${(mentor['expertise'] as List? ?? []).join(', ')}',
                ),
                const SizedBox(height: 10),
                Text(
                  '${_slotsFor(mentor['id'] as String).length} slot tersedia · 30 menit',
                ),
                FilledButton(
                  key: Key('pilot-book-${mentor['id']}'),
                  onPressed:
                      _busy ||
                          service == null ||
                          _slotsFor(mentor['id'] as String).isEmpty
                      ? null
                      : () => _book(mentor, service),
                  child: const Text('Pilih slot dan isi brief'),
                ),
              ],
            ),
          ),
        ),
    ];
  }

  List<Widget> _availability() => [
    _heading('Ketersediaan mentor'),
    const Text(
      'Terbitkan slot 30 menit pada menit 00 atau 30. Jadwal ditampilkan dalam WIB. Slot dengan permintaan aktif perlu diselesaikan sebelum ditutup.',
    ),
    Align(
      alignment: Alignment.centerLeft,
      child: OutlinedButton.icon(
        key: const Key('pilot-add-slot'),
        onPressed: _busy
            ? null
            : () => pilotTextForm(
                context,
                title: 'Tambah ketersediaan 30 menit',
                label: 'Mulai (YYYY-MM-DD HH:mm, WIB)',
                field: 'start',
                submit: (v) => _act('availability', {
                  'startAtMs': pilotParseWib(v['start'] as String),
                }),
              ),
        icon: const Icon(Icons.add),
        label: const Text('Tambah slot'),
      ),
    ),
    for (final slot in _data!.slots.where((s) => s['mentorId'] == _data!.uid))
      Card(
        child: ListTile(
          title: Text(pilotDate((slot['startAtMs'] as num).toInt())),
          subtitle: Text(
            slot['active'] != true
                ? 'Ditutup'
                : slot['reserved'] == true
                ? 'Terkonfirmasi'
                : '${slot['pendingCount']} permintaan · tersedia',
          ),
          trailing: IconButton(
            tooltip: 'Tutup slot',
            onPressed:
                _busy ||
                    slot['active'] != true ||
                    slot['reserved'] == true ||
                    (slot['pendingCount'] as num) > 0
                ? null
                : () => _act('closeSlot', {'slotId': slot['id']}),
            icon: const Icon(Icons.event_busy),
          ),
        ),
      ),
  ];

  List<Widget> _adminOverview() {
    final metrics = pilotMap(_data!.data['metrics']);
    return [
      _heading('Pemantauan pilot 5 sesi'),
      Text(
        'Sesi selesai: ${metrics['completedSessions']} · dibatalkan: ${metrics['cancelled']} · no-show: ${metrics['noShows']}',
      ),
      Text(
        'Peserta menandai ≥1 langkah dalam 7 hari: ${metrics['participantsWithOneStepIn7Days']} dari ${metrics['completedParticipants']} peserta sesi selesai.',
      ),
      Text(
        '${metrics['pending7DayObservation']} sesi masih dalam masa observasi 7 hari. Progres adalah laporan mahasiswa, bukan penilaian otomatis kualitas proposal.',
      ),
      const SizedBox(height: 8),
      OutlinedButton.icon(
        onPressed: () => Get.toNamed(Routes.ADMIN_MODERATION),
        icon: const Icon(Icons.flag_outlined),
        label: const Text('Buka laporan pada moderasi admin'),
      ),
      _heading('Feedback privat — hanya admin'),
      if (pilotMaps(_data!.data['adminFeedback']).isEmpty)
        const Text('Belum ada feedback.'),
      for (final feedback in pilotMaps(_data!.data['adminFeedback']))
        Card(
          child: ListTile(
            title: Text(
              '${pilotRoleLabel(feedback['authorRole'] as String)} · skor ${feedback['score']}/5',
            ),
            subtitle: Text(
              '${feedback['comment']}\nSesi: ${feedback['bookingId']}',
            ),
          ),
        ),
    ];
  }

  Widget _bookingCard(PilotBooking b) {
    final value = b.data,
        isStudent = _data!.role == 'customer',
        isMentor = _data!.role == 'mentor',
        isAdmin = _data!.role == 'admin';
    final previous = _data!.bookings.where(
      (p) =>
          p.id != b.id &&
          p.studentId == b.studentId &&
          p.mentorId == b.mentorId &&
          p.status == 'completed' &&
          p.startAtMs < b.startAtMs,
    );
    final ownFeedback = _data!.feedback
        .where((f) => f['bookingId'] == b.id)
        .firstOrNull;
    final preparation = _data!.preparations
        .where((p) => p['bookingId'] == b.id)
        .firstOrNull;
    Widget action(String label, VoidCallback call, {Key? key}) =>
        OutlinedButton(
          key: key,
          onPressed: _busy ? null : call,
          child: Text(label),
        );
    return Card(
      key: Key('pilot-session-${b.id}'),
      margin: const EdgeInsets.only(bottom: 12),
      child: ExpansionTile(
        key: PageStorageKey('pilot-expand-${b.id}'),
        maintainState: true,
        title: Text(
          '${value['serviceName']} · ${isStudent ? value['mentorName'] : value['studentName']}',
        ),
        subtitle: Text(
          '${pilotStatuses[b.status] ?? b.status}\n${pilotDate(b.startAtMs)} · 30 menit',
        ),
        childrenPadding: const EdgeInsets.all(18),
        expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Target: ${value['target']}'),
          const SizedBox(height: 8),
          Text('Kendala: ${value['obstacle']}'),
          Text(
            'Tenggat proposal: ${pilotDate((value['deadlineMs'] as num).toInt())}',
          ),
          Text(
            value['bringsDraft'] == true
                ? 'Mahasiswa akan membawa draft saat sesi.'
                : 'Draft tidak diwajibkan.',
          ),
          if ((value['decisionReason']?.toString() ?? '').isNotEmpty)
            Text('Catatan status: ${value['decisionReason']}'),
          if (b.status == 'confirmed') ...[
            const Divider(),
            const Text(
              'Agenda sesi: 5 menit sepakati target → 20 menit review → 5 menit sepakati revisi.',
            ),
            TextButton.icon(
              onPressed: () async {
                final ok = await launchUrl(
                  Uri.parse(value['meetingUrl'] as String),
                  mode: LaunchMode.externalApplication,
                );
                if (!ok) _notice('Tautan Meet belum dapat dibuka.');
              },
              icon: const Icon(Icons.open_in_new),
              label: const Text('Buka Google Meet'),
            ),
            if (value['reminderAtMs'] != null)
              Text(
                'Reminder manual dicatat admin: ${pilotDate((value['reminderAtMs'] as num).toInt())}',
              ),
          ],
          if (isMentor && b.active) ...[
            const Divider(),
            if (preparation != null)
              Text('Persiapan pribadi Anda: ${preparation['note']}'),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                action(
                  'Catatan persiapan privat',
                  () => _textAction(
                    b,
                    'savePreparation',
                    'Persiapan pribadi mentor',
                    'Catatan hanya untuk mentor terkait/admin',
                    field: 'note',
                    initial: preparation?['note'] as String? ?? '',
                  ),
                ),
                if (b.status == 'requested') ...[
                  action(
                    value['mentorReadAtMs'] == null
                        ? 'Saya sudah membaca brief'
                        : 'Brief sudah dibaca',
                    () => _act('readBrief', {'bookingId': b.id}),
                    key: Key('pilot-read-${b.id}'),
                  ),
                  if (value['mentorReadAtMs'] != null) ...[
                    action(
                      'Terima permintaan',
                      () => pilotTextForm(
                        context,
                        title: 'Konfirmasi sesi 30 menit',
                        label: 'Tautan Google Meet (dapat disiapkan admin)',
                        field: 'meetingUrl',
                        initial: value['meetingUrl'] as String? ?? '',
                        submit: (v) => _act('respond', {
                          'bookingId': b.id,
                          'decision': 'confirmed',
                          ...v,
                        }),
                      ),
                      key: Key('pilot-accept-${b.id}'),
                    ),
                    action(
                      'Tolak permintaan',
                      () => pilotTextForm(
                        context,
                        title: 'Tolak permintaan',
                        label: 'Alasan penolakan',
                        submit: (v) => _act('respond', {
                          'bookingId': b.id,
                          'decision': 'declined',
                          ...v,
                        }),
                      ),
                    ),
                  ],
                ],
                if (b.status == 'confirmed' &&
                    DateTime.now().millisecondsSinceEpoch >= b.endAtMs)
                  action(
                    'Simpan ringkasan dan revisi',
                    () => showDialog<void>(
                      context: context,
                      builder: (_) => PilotOutcomeForm(
                        submit: (v) =>
                            _act('complete', {'bookingId': b.id, ...v}),
                      ),
                    ),
                    key: Key('pilot-complete-${b.id}'),
                  ),
              ],
            ),
          ],
          if (b.status == 'completed') ...[
            const Divider(),
            Text(
              'Ringkasan: ${value['summary']}',
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
            for (final step in b.steps)
              CheckboxListTile(
                key: Key('pilot-progress-${b.id}-${step['id']}'),
                contentPadding: EdgeInsets.zero,
                value: step['done'] as bool,
                onChanged: !isStudent || _busy
                    ? null
                    : (done) => _act('progress', {
                        'bookingId': b.id,
                        'stepId': step['id'],
                        'done': done ?? false,
                      }),
                title: Text(step['instruction'] as String),
                subtitle: Text(
                  'Tenggat: ${pilotDate((step['dueAtMs'] as num).toInt())}',
                ),
              ),
            if (!isAdmin) ...[
              if (ownFeedback != null)
                Text(
                  'Feedback pribadi Anda: ${ownFeedback['score']}/5 · ${ownFeedback['comment']}',
                ),
              action(
                ownFeedback == null
                    ? 'Isi feedback privat'
                    : 'Perbarui feedback privat',
                () => showDialog<void>(
                  context: context,
                  builder: (_) => PilotFeedbackForm(
                    submit: (v) => _act('feedback', {'bookingId': b.id, ...v}),
                  ),
                ),
              ),
            ],
            if (isStudent)
              action('Booking ulang mentor yang sama', () {
                final mentor = _data!.mentors
                    .where((m) => m['id'] == b.mentorId)
                    .firstOrNull;
                final service = _data!.services
                    .where((s) => s['id'] == value['serviceId'])
                    .firstOrNull;
                if (mentor == null || service == null) {
                  _notice('Layanan mentor tidak lagi tersedia.');
                } else {
                  _book(mentor, service);
                }
              }),
          ],
          if (previous.isNotEmpty) ...[
            const Divider(),
            const Text(
              'Catatan bersama dari sesi sebelumnya',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
            for (final old in previous) ...[
              Text('${pilotDate(old.startAtMs)}: ${old.data['summary']}'),
              for (final step in old.steps)
                Text(
                  '${step['done'] == true ? 'Selesai' : 'Belum selesai'} — ${step['instruction']}',
                ),
            ],
          ],
          if (isAdmin && b.active) ...[
            const Divider(),
            const Text('Penanganan manual admin'),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                action(
                  'Atur tautan Meet',
                  () => _textAction(
                    b,
                    'setMeeting',
                    'Tautan sesi privat',
                    'https://meet.google.com/xxx-xxxx-xxx',
                    field: 'meetingUrl',
                    initial: value['meetingUrl'] as String? ?? '',
                  ),
                ),
                action('Jadwalkan ulang', () => _reschedule(b)),
                if (b.status == 'confirmed')
                  action(
                    'Catat reminder manual',
                    () => _textAction(
                      b,
                      'reminder',
                      'Catat reminder yang sudah dikirim manual',
                      'Kanal dan waktu pengiriman (tidak mengirim otomatis)',
                    ),
                  ),
                if (b.status == 'confirmed' &&
                    DateTime.now().millisecondsSinceEpoch >= b.endAtMs)
                  action('Catat no-show', () => _noShow(b)),
              ],
            ),
          ],
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (b.active)
                action(
                  'Batalkan sesi',
                  () => _textAction(
                    b,
                    'cancel',
                    'Pembatalan sesi',
                    'Alasan pembatalan',
                  ),
                ),
              if (!isAdmin)
                action(
                  'Laporkan ke admin',
                  () => _textAction(
                    b,
                    'report',
                    'Laporan privat ke admin',
                    'Jelaskan masalah tanpa menyalin proposal/tautan sesi',
                    field: 'details',
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _reschedule(PilotBooking b) async {
    final slots = _slotsFor(
      b.mentorId,
    ).where((s) => s['id'] != b.data['slotId']).toList();
    if (slots.isEmpty) {
      _notice('Mentor perlu menambah slot pengganti terlebih dahulu.');
      return;
    }
    String? selected;
    final reason = TextEditingController();
    try {
      await showDialog<void>(
        context: context,
        builder: (ctx) => StatefulBuilder(
          builder: (ctx, setDialog) => PilotFormShell(
            title: 'Jadwalkan ulang setelah kesepakatan',
            children: [
              DropdownButtonFormField<String>(
                initialValue: selected,
                isExpanded: true,
                decoration: pilotInput('Slot pengganti'),
                items: slots
                    .map(
                      (s) => DropdownMenuItem(
                        value: s['id'] as String,
                        child: Text(pilotDate((s['startAtMs'] as num).toInt())),
                      ),
                    )
                    .toList(),
                onChanged: (v) => setDialog(() => selected = v),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: reason,
                maxLength: 500,
                decoration: pilotInput('Alasan / konfirmasi kedua pihak'),
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: selected == null
                    ? null
                    : () async {
                        final ok = await _act('reschedule', {
                          'bookingId': b.id,
                          'slotId': selected,
                          'reason': reason.text,
                        });
                        if (ok && ctx.mounted) Navigator.of(ctx).pop();
                      },
                child: const Text('Simpan jadwal pengganti'),
              ),
            ],
          ),
        ),
      );
    } finally {
      reason.dispose();
    }
  }

  Future<void> _noShow(PilotBooking b) async {
    var party = 'student';
    final reason = TextEditingController();
    try {
      await showDialog<void>(
        context: context,
        builder: (ctx) => StatefulBuilder(
          builder: (ctx, setDialog) => PilotFormShell(
            title: 'Catat no-show setelah peninjauan',
            children: [
              DropdownButtonFormField<String>(
                initialValue: party,
                decoration: pilotInput('Pihak yang tidak hadir'),
                items: const [
                  DropdownMenuItem(value: 'student', child: Text('Mahasiswa')),
                  DropdownMenuItem(value: 'mentor', child: Text('Mentor')),
                  DropdownMenuItem(value: 'both', child: Text('Kedua pihak')),
                  DropdownMenuItem(
                    value: 'unknown',
                    child: Text('Belum dapat dipastikan'),
                  ),
                ],
                onChanged: (v) => setDialog(() => party = v ?? 'unknown'),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: reason,
                maxLength: 500,
                decoration: pilotInput('Hasil pemeriksaan admin'),
              ),
              FilledButton(
                onPressed: () async {
                  final ok = await _act('noShow', {
                    'bookingId': b.id,
                    'party': party,
                    'reason': reason.text,
                  });
                  if (ok && ctx.mounted) Navigator.of(ctx).pop();
                },
                child: const Text('Simpan no-show'),
              ),
            ],
          ),
        ),
      );
    } finally {
      reason.dispose();
    }
  }
}
