import 'package:cermatify/app/data/services/support_admin_service.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final activeAdmin = <String, dynamic>{
    'nama': 'Admin Cermatify',
    'role': 'admin',
    'status': 'active',
    'accountStatus': 'active',
  };

  test(
    'support reads the designated account when multiple admins exist',
    () async {
      final profiles = {
        'other-admin': {...activeAdmin, 'nama': 'Another administrator'},
        supportAdminUserId: activeAdmin,
      };
      final requested = <String>[];
      final admin = await findSupportAdmin(
        currentUserId: 'customer',
        readProfile: (id) async {
          requested.add(id);
          return profiles[id];
        },
      );

      expect(requested, [supportAdminUserId]);
      expect(admin?.id, supportAdminUserId);
      expect(admin?.name, 'Admin Cermatify');
    },
  );

  for (final profile in <Map<String, dynamic>?>[
    null,
    {...activeAdmin, 'role': 'customer'},
    {...activeAdmin, 'status': 'inactive'},
    {...activeAdmin, 'accountStatus': 'disabled'},
  ]) {
    test(
      'an unavailable support account never falls back to another admin: $profile',
      () async {
        final requested = <String>[];
        final admin = await findSupportAdmin(
          currentUserId: 'customer',
          readProfile: (id) async {
            requested.add(id);
            return id == supportAdminUserId ? profile : activeAdmin;
          },
        );
        expect(admin, isNull);
        expect(requested, [supportAdminUserId]);
      },
    );
  }

  for (final currentUser in ['', supportAdminUserId]) {
    test(
      'missing sessions and the support account cannot open a self chat: $currentUser',
      () async {
        final admin = await findSupportAdmin(
          currentUserId: currentUser,
          readProfile: (_) async => fail('No profile lookup should be needed'),
        );
        expect(admin, isNull);
      },
    );
  }

  test(
    'support name changes keep the same recipient and legacy names work',
    () async {
      for (final names in [
        {'nama': 'Admin Cerma'},
        {'namaLengkap': 'Legacy support name'},
        {'nama': '   '},
      ]) {
        final profile = {...activeAdmin}..remove('nama');
        profile.addAll(names);
        final admin = await findSupportAdmin(
          currentUserId: 'mentor',
          readProfile: (_) async => profile,
        );
        expect(admin?.id, supportAdminUserId);
        expect(
          admin?.name,
          (names['nama'] ?? names['namaLengkap'])!.trim().isEmpty
              ? supportAdminDisplayName
              : (names['nama'] ?? names['namaLengkap'])!.trim(),
        );
      }
    },
  );

  test(
    'network failures stay errors instead of selecting a different recipient',
    () async {
      await expectLater(
        findSupportAdmin(
          currentUserId: 'customer',
          readProfile: (_) async => throw StateError('offline'),
        ),
        throwsStateError,
      );
    },
  );
}
