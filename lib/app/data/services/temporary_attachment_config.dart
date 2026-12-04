/// This first integration is explicitly local-only. A release build cannot
/// switch it on by providing a backend URL or a Dart define alone.
class TemporaryAttachmentConfig {
  TemporaryAttachmentConfig._();
  static const enabled = bool.fromEnvironment(
    'CERMATIFY_TEMPORARY_ATTACHMENTS',
  );
  static const maxSizeBytes = 50 * 1024 * 1024;
  static bool _localReady = false;
  static String _host = 'localhost';
  static bool get available => enabled && _localReady;
  static Uri get baseUri => Uri.parse('http://$_host:51833');
  static void markLocalReady(String project, String host) {
    if (!enabled ||
        project != 'demo-cermatify-pilot' ||
        !{'localhost', '127.0.0.1'}.contains(host)) {
      throw StateError('Lampiran sementara hanya untuk emulator demo lokal.');
    }
    _host = host;
    _localReady = true;
  }
}
