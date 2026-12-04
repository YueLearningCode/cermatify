import 'dart:async';
import 'package:cermatify/app/data/widgets/account_policy_gate.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

const activeProfile = <String, dynamic>{
  'status': 'active',
  'accountStatus': 'active',
  'adultConfirmed': true,
  'termsVersion': '2026-11-01',
  'termsAcceptedAt': 'present',
};

void main() {
  testWidgets(
    'a delayed restored session waits before reading the correct profile',
    (tester) async {
      final sessions = StreamController<String?>();
      addTearDown(sessions.close);
      final requested = <String>[];
      await tester.pumpWidget(
        MaterialApp(
          home: AccountPolicyGate(
            sessions: sessions.stream,
            watchProfile: (uid) {
              requested.add(uid);
              return Stream.value(activeProfile);
            },
            child: const Text('Private chat'),
          ),
        ),
      );
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      expect(find.text('Data akun belum dapat dimuat.'), findsNothing);
      expect(requested, isEmpty);
      sessions.add('restored-user');
      await tester.pumpAndSettle();
      expect(requested, ['restored-user']);
      expect(find.text('Private chat'), findsOneWidget);
    },
  );
  testWidgets(
    'sign-out and another account never reuse the previous private profile',
    (tester) async {
      final sessions = StreamController<String?>();
      addTearDown(sessions.close);
      final requested = <String>[];
      await tester.pumpWidget(
        MaterialApp(
          home: AccountPolicyGate(
            sessions: sessions.stream,
            watchProfile: (uid) {
              requested.add(uid);
              return Stream.value(
                uid == 'active'
                    ? activeProfile
                    : {...activeProfile, 'accountStatus': 'disabled'},
              );
            },
            child: const Text('Private chat'),
          ),
        ),
      );
      sessions.add('active');
      await tester.pumpAndSettle();
      expect(find.text('Private chat'), findsOneWidget);
      sessions.add(null);
      await tester.pumpAndSettle();
      expect(find.text('Private chat'), findsNothing);
      sessions.add('disabled');
      await tester.pumpAndSettle();
      expect(requested, ['active', 'disabled']);
      expect(find.text('Private chat'), findsNothing);
      expect(find.textContaining('Akses akun belum tersedia'), findsOneWidget);
    },
  );
  testWidgets(
    'profile errors are retriable without exposing the protected page',
    (tester) async {
      var calls = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: AccountPolicyGate(
            sessions: Stream.value('user'),
            watchProfile: (_) => ++calls == 1
                ? Stream<Map<String, dynamic>?>.error(StateError('offline'))
                : Stream.value(activeProfile),
            child: const Text('Private chat'),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Private chat'), findsNothing);
      await tester.tap(find.text('Coba lagi'));
      await tester.pumpAndSettle();
      expect(find.text('Private chat'), findsOneWidget);
    },
  );
}
