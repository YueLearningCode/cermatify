import 'account_policy.dart';

// Use the verified support account rather than the first admin in a query.
const supportAdminUserId = 'g3occztTisTlws3CD4HEroavk3J2';
const supportAdminDisplayName = 'Admin Cermatify';

class SupportAdminContact {
  const SupportAdminContact({required this.id, required this.name});

  final String id;
  final String name;
}

Future<SupportAdminContact?> findSupportAdmin({
  required String currentUserId,
  required Future<Map<String, dynamic>?> Function(String userId) readProfile,
}) async {
  if (currentUserId.isEmpty || currentUserId == supportAdminUserId) return null;

  final profile = await readProfile(supportAdminUserId);
  if (profile?['role'] != 'admin' || !AccountPolicy.isActive(profile)) {
    return null;
  }
  final name = (profile?['nama'] ?? profile?['namaLengkap'])?.toString().trim();
  return SupportAdminContact(
    id: supportAdminUserId,
    name: name == null || name.isEmpty ? supportAdminDisplayName : name,
  );
}
