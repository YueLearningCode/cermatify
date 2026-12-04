import 'package:cermatify/app/data/services/mentoring_pilot_config.dart';
import 'package:cermatify/app/modules/mentoring_pilot/mentoring_pilot_models.dart';
import 'package:cermatify/app/modules/mentoring_pilot/mentoring_pilot_repository.dart';
import 'package:cermatify/app/modules/mentoring_pilot/mentoring_pilot_view.dart';
import 'package:cermatify/app/routes/app_pages.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:intl/intl.dart';

class PilotUiFixture implements MentoringPilotRepository {
  String role = 'customer';
  final actions = <String>[];
  final bookings = <Map<String, dynamic>>[];
  final feedback = <Map<String, dynamic>>[];
  int get future =>
      ((DateTime.now().millisecondsSinceEpoch + 86400000) / 1800000).ceil() *
      1800000;
  @override
  Future<PilotSnapshot> load() async => PilotSnapshot({
    'uid': role == 'mentor'
        ? 'mentor'
        : role == 'admin'
        ? 'admin'
        : 'student',
    'role': role,
    'name': role,
    'services': [
      {
        'id': 'lkti',
        'name': 'LKTI Competition',
        'categoryName': 'Karya Tulis & Penelitian',
      },
    ],
    'mentors': [
      {
        'id': 'mentor',
        'name': 'Mentor Pilot',
        'bio': 'Struktur dan metode proposal',
        'major': 'Informatika',
        'campus': 'Kampus Pilot',
        'expertise': ['LKTI Competition'],
        'serviceIds': ['lkti'],
      },
    ],
    'slots': [
      {
        'id': 'slot-1',
        'mentorId': 'mentor',
        'startAtMs': future,
        'endAtMs': future + 1800000,
        'active': true,
        'reserved': false,
        'pendingCount': 0,
      },
    ],
    'bookings': bookings,
    'ownFeedback': feedback
        .where(
          (f) => f['authorId'] == (role == 'mentor' ? 'mentor' : 'student'),
        )
        .toList(),
    'preparations': [],
    'metrics': {
      'completedSessions': 0,
      'cancelled': 0,
      'noShows': 0,
      'participantsWithOneStepIn7Days': 0,
      'completedParticipants': 0,
      'pending7DayObservation': 0,
    },
    'adminFeedback': [],
  });
  @override
  Future<void> act(String action, Map<String, dynamic> values) async {
    actions.add(action);
    if (action == 'request') {
      bookings.add({
        'id': 'booking-${bookings.length + 1}',
        'studentId': 'student',
        'studentName': 'Mahasiswa Pilot',
        'mentorId': 'mentor',
        'mentorName': 'Mentor Pilot',
        'serviceId': 'lkti',
        'serviceName': 'LKTI Competition',
        'status': 'requested',
        'startAtMs': future,
        'endAtMs': future + 1800000,
        'createdAtMs': DateTime.now().millisecondsSinceEpoch,
        'meetingUrl': '',
        'mentorReadAtMs': null,
        'summary': '',
        'steps': [],
        ...values,
      });
      return;
    }
    final b = bookings.firstWhere((b) => b['id'] == values['bookingId']);
    if (action == 'readBrief') {
      b['mentorReadAtMs'] = DateTime.now().millisecondsSinceEpoch;
    }
    if (action == 'respond') {
      b['status'] = values['decision'];
      b['meetingUrl'] = values['meetingUrl'];
      // Simulate elapsed session time in the UI fixture; backend timing uses real
      // Firestore integration tests with an injected server clock separately.
      b['startAtMs'] = DateTime.now().millisecondsSinceEpoch - 3600000;
      b['endAtMs'] = DateTime.now().millisecondsSinceEpoch - 1800000;
    }
    if (action == 'complete') {
      b['status'] = 'completed';
      b['summary'] = values['summary'];
      b['steps'] = pilotMaps(values['steps']).indexed
          .map((e) => {'id': 'step-${e.$1 + 1}', ...e.$2, 'done': false})
          .toList();
    }
    if (action == 'progress') {
      for (final step in b['steps'] as List) {
        if (step['id'] == values['stepId']) {
          step['done'] = values['done'];
        }
      }
    }
    if (action == 'feedback') {
      feedback.add({
        'bookingId': b['id'],
        'authorId': role == 'mentor' ? 'mentor' : 'student',
        ...values,
      });
    }
  }
}

Future<void> tapVisible(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

Future<void> showPilot(WidgetTester tester, PilotUiFixture repo) async {
  await tester.pumpWidget(const SizedBox());
  await tester.pump();
  await tester.pumpWidget(
    MaterialApp(
      theme: ThemeData(useMaterial3: false),
      home: MentoringPilotView(repository: repo),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));
  test(
    'pilot defaults OFF, cannot be enabled with production project and adds no release route',
    () {
      expect(MentoringPilotConfig.enabled, isFalse);
      expect(MentoringPilotConfig.available, isFalse);
      expect(
        () => MentoringPilotConfig.markLocalReady('cermatify', '127.0.0.1'),
        throwsStateError,
      );
      expect(AppPages.routes.any((r) => r.name == '/mentoring-pilot'), isFalse);
    },
  );
  test('WIB date parsing is strict and retains explicit UTC conversion', () {
    expect(
      pilotParseWib('2030-01-02 09:00'),
      DateTime.utc(2030, 1, 2, 2).millisecondsSinceEpoch,
    );
    expect(pilotParseWib('2030-02-31', dateOnly: true), isNull);
    expect(
      pilotParseWib('2030-01-02', dateOnly: true),
      DateTime.utc(2030, 1, 2, 16, 59).millisecondsSinceEpoch,
    );
    expect(pilotParseWib('2030-1-2', dateOnly: true), isNull);
  });
  testWidgets('direct pilot view is unavailable with the release flag OFF', (
    tester,
  ) async {
    await tester.pumpWidget(const MaterialApp(home: MentoringPilotView()));
    expect(find.textContaining('Pilot belum aktif'), findsOneWidget);
    expect(find.byKey(const Key('pilot-service')), findsNothing);
  });
  testWidgets(
    'student and mentor complete the pilot UI flow through a checked revision and private feedback',
    (tester) async {
      tester.view.reset();
      tester.view.physicalSize = const Size(1100, 1100);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final repo = PilotUiFixture();
      final due = DateFormat(
        'yyyy-MM-dd',
      ).format(DateTime.now().add(const Duration(days: 10)));
      await showPilot(tester, repo);
      await tapVisible(tester, find.byKey(const Key('pilot-book-mentor')));
      await tapVisible(tester, find.byKey(const Key('pilot-request-submit')));
      expect(
        find.text('Tulis satu target yang ingin dicapai.'),
        findsOneWidget,
      );
      expect(repo.actions, isEmpty);
      await tapVisible(tester, find.byKey(const Key('pilot-slot')));
      await tester.tap(find.textContaining('WIB').last);
      await tester.pumpAndSettle();
      await tester.enterText(
        find.byKey(const Key('pilot-target')),
        'Perjelas indikator tujuan',
      );
      await tester.enterText(
        find.byKey(const Key('pilot-obstacle')),
        'Hasil belum terukur',
      );
      await tester.enterText(find.byKey(const Key('pilot-deadline')), due);
      await tapVisible(tester, find.byKey(const Key('pilot-request-submit')));
      expect(repo.actions, contains('request'));
      expect(repo.bookings.first['target'], 'Perjelas indikator tujuan');
      expect(repo.bookings.first['bringsDraft'], false);
      repo.role = 'mentor';
      await showPilot(tester, repo);
      await tapVisible(
        tester,
        find.textContaining('LKTI Competition · Mahasiswa'),
      );
      expect(find.byKey(const Key('pilot-accept-booking-1')), findsNothing);
      await tapVisible(tester, find.byKey(const Key('pilot-read-booking-1')));
      await tapVisible(tester, find.byKey(const Key('pilot-accept-booking-1')));
      await tester.enterText(
        find.byKey(const Key('pilot-dialog-input')),
        'https://meet.google.com/abc-defg-hij',
      );
      await tapVisible(tester, find.byKey(const Key('pilot-dialog-submit')));
      expect(repo.bookings.first['status'], 'confirmed');
      await tapVisible(
        tester,
        find.byKey(const Key('pilot-complete-booking-1')),
      );
      await tester.enterText(
        find.byKey(const Key('pilot-summary')),
        'Sepakati satu hasil yang terukur.',
      );
      await tester.enterText(
        find.byKey(const Key('pilot-step-0')),
        'Tambahkan indikator dan cara mengukurnya',
      );
      await tester.enterText(
        find.byKey(const Key('pilot-step-deadline-0')),
        due,
      );
      await tapVisible(tester, find.byKey(const Key('pilot-outcome-submit')));
      expect(repo.bookings.first['status'], 'completed');
      repo.role = 'customer';
      await showPilot(tester, repo);
      await tapVisible(
        tester,
        find.textContaining('LKTI Competition · Mentor'),
      );
      await tapVisible(
        tester,
        find.byKey(const Key('pilot-progress-booking-1-step-1')),
      );
      expect((repo.bookings.first['steps'] as List).first['done'], true);
      await tapVisible(tester, find.text('Isi feedback privat'));
      expect(find.textContaining('bukan rating publik'), findsOneWidget);
      await tester.enterText(
        find.byKey(const Key('pilot-feedback-comment')),
        'Saya tahu langkah revisi berikutnya.',
      );
      await tapVisible(tester, find.byKey(const Key('pilot-feedback-submit')));
      expect(
        repo.actions,
        containsAllInOrder([
          'request',
          'readBrief',
          'respond',
          'complete',
          'progress',
          'feedback',
        ]),
      );
      await tapVisible(tester, find.text('Booking ulang mentor yang sama'));
      expect(find.text('Brief Review Proposal Lomba'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets('pilot cards remain usable on a narrow phone viewport', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 820);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await showPilot(tester, PilotUiFixture());
    expect(find.text('Review Proposal Lomba'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tapVisible(tester, find.byKey(const Key('pilot-book-mentor')));
    expect(find.byKey(const Key('pilot-target')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
