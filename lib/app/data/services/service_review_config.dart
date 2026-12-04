/// Reviews stay local until the new rules and publication flow are approved
/// for production. This does not enable or change private mentoring feedback.
class ServiceReviewConfig {
  ServiceReviewConfig._();
  static const enabled = bool.fromEnvironment('CERMATIFY_SERVICE_REVIEWS');
  static bool _localReady = false;
  static bool get available => enabled && _localReady;
  static void markLocalReady(String project, String host) {
    if (!enabled ||
        project != 'demo-cermatify-pilot' ||
        !{'localhost', '127.0.0.1'}.contains(host)) {
      throw StateError('Ulasan baru hanya untuk emulator demo lokal.');
    }
    _localReady = true;
  }
}
