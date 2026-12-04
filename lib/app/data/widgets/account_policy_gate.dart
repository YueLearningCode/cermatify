import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import '../services/account_policy.dart';
import '../services/session_state.dart';
import '../../routes/app_pages.dart';

class AccountPolicyGate extends StatefulWidget {
  const AccountPolicyGate({
    super.key,
    required this.child,
    this.sessions,
    this.watchProfile,
  });
  final Widget child;

  /// Injectable streams keep session restoration tests independent of Firebase.
  final Stream<String?>? sessions;
  final Stream<Map<String, dynamic>?> Function(String uid)? watchProfile;
  @override
  State<AccountPolicyGate> createState() => _AccountPolicyGateState();
}

class _AccountPolicyGateState extends State<AccountPolicyGate> {
  late final _sessions =
      widget.sessions ??
      FirebaseAuth.instance.authStateChanges().map((user) => user?.uid);
  String? _profileUid;
  DocumentReference<Map<String, dynamic>>? _profile;
  Stream<Map<String, dynamic>?>? _stream;

  Stream<Map<String, dynamic>?> _watchProfile(String uid) {
    if (widget.watchProfile != null) return widget.watchProfile!(uid);
    _profile = FirebaseFirestore.instance.collection('users').doc(uid);
    return _profile!.snapshots().map((snapshot) => snapshot.data());
  }

  Widget _loading() =>
      const Scaffold(body: Center(child: CircularProgressIndicator()));

  Widget _error({bool canRetry = false}) => Scaffold(
    body: Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Text('Data akun belum dapat dimuat.'),
          if (canRetry)
            TextButton(
              onPressed: () =>
                  setState(() => _stream = _watchProfile(_profileUid!)),
              child: const Text('Coba lagi'),
            ),
          TextButton(onPressed: _leave, child: const Text('Kembali ke login')),
        ],
      ),
    ),
  );

  Future<void> _leave() async {
    await FirebaseAuth.instance.signOut();
    await SessionState.clear();
    Get.offAllNamed(Routes.LOGIN);
  }

  @override
  Widget build(BuildContext context) => StreamBuilder<String?>(
    stream: _sessions,
    builder: (context, session) {
      // On a full web reload Auth restores the saved session asynchronously.
      // Never freeze currentUser == null before the first auth-state event.
      if (session.connectionState == ConnectionState.waiting) return _loading();
      final uid = session.data;
      if (session.hasError || uid == null) {
        _profileUid = null;
        _profile = null;
        _stream = null;
        return _error();
      }
      if (_profileUid != uid) {
        _profileUid = uid;
        _stream = _watchProfile(uid);
      }
      return _buildProfile(uid);
    },
  );

  Widget _buildProfile(String uid) => StreamBuilder<Map<String, dynamic>?>(
    key: ValueKey(uid),
    stream: _stream,
    builder: (context, snapshot) {
      if (snapshot.hasError ||
          (snapshot.connectionState != ConnectionState.waiting &&
              snapshot.data == null)) {
        return _error(canRetry: true);
      }
      if (!snapshot.hasData) {
        return _loading();
      }
      final profile = snapshot.data;
      if (!AccountPolicy.canUseAccount(profile)) {
        return Scaffold(
          body: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text(
                    'Akses akun belum tersedia. Hubungi cermatifycompany@gmail.com untuk peninjauan akun atau penyelesaian pesanan.',
                  ),
                  TextButton(
                    onPressed: () => Get.toNamed(Routes.DELETE_ACCOUNT),
                    child: const Text('Privasi dan penghapusan akun'),
                  ),
                  TextButton(onPressed: _leave, child: const Text('Keluar')),
                ],
              ),
            ),
          ),
        );
      }
      if (AccountPolicy.hasConsent(profile)) return widget.child;
      return Scaffold(
        body: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: SizedBox(
              width: 520,
              child: PolicyConsentForm(
                accept: () => _profile!.update({
                  'adultConfirmed': true,
                  'termsVersion': AccountPolicy.version,
                  'termsAcceptedAt': FieldValue.serverTimestamp(),
                }),
                leave: _leave,
                openTerms: () => Get.toNamed(Routes.TERMS),
                openPrivacy: () => Get.toNamed(Routes.PRIVACY),
              ),
            ),
          ),
        ),
      );
    },
  );
}

class PolicyConsentForm extends StatefulWidget {
  const PolicyConsentForm({
    super.key,
    required this.accept,
    required this.leave,
    required this.openTerms,
    required this.openPrivacy,
  });
  final Future<void> Function() accept;
  final VoidCallback leave, openTerms, openPrivacy;
  @override
  State<PolicyConsentForm> createState() => _PolicyConsentFormState();
}

class _PolicyConsentFormState extends State<PolicyConsentForm> {
  bool _adult = false, _agreed = false, _busy = false;
  String? _error;
  Future<void> _submit() async {
    if (!_adult || !_agreed || _busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.accept();
    } catch (_) {
      if (mounted) {
        setState(
          () => _error = 'Persetujuan belum tersimpan. Silakan coba lagi.',
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Column(
    mainAxisSize: MainAxisSize.min,
    children: [
      Text(
        'Sebelum menggunakan Cermatify',
        style: Theme.of(context).textTheme.titleLarge,
      ),
      const SizedBox(height: 16),
      const Text(
        'Layanan ditujukan untuk pengguna berusia 18 tahun ke atas. Gunakan chat dan layanan dengan menghormati pengguna lain. Jika belum memenuhi batas usia, keluar dan hubungi bantuan untuk urusan akun yang sudah ada.',
      ),
      CheckboxListTile(
        value: _adult,
        onChanged: _busy ? null : (value) => setState(() => _adult = value!),
        title: const Text('Saya sudah berusia 18 tahun atau lebih.'),
      ),
      Wrap(
        alignment: WrapAlignment.center,
        children: [
          TextButton(
            onPressed: widget.openTerms,
            child: const Text('Baca syarat layanan'),
          ),
          TextButton(
            onPressed: widget.openPrivacy,
            child: const Text('Baca kebijakan privasi'),
          ),
        ],
      ),
      CheckboxListTile(
        value: _agreed,
        onChanged: _busy ? null : (value) => setState(() => _agreed = value!),
        title: const Text(
          'Saya menyetujui syarat layanan dan telah membaca kebijakan privasi.',
        ),
      ),
      if (_error != null)
        Text(
          _error!,
          style: TextStyle(color: Theme.of(context).colorScheme.error),
        ),
      FilledButton(
        onPressed: !_adult || !_agreed || _busy ? null : _submit,
        child: Text(_busy ? 'Menyimpan...' : 'Setuju dan lanjutkan'),
      ),
      TextButton(
        onPressed: _busy ? null : widget.leave,
        child: const Text('Keluar'),
      ),
    ],
  );
}
