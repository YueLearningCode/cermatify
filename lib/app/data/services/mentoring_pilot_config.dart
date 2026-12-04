/// The pilot is opt-in and only available after the separate demo entrypoint
/// configures local emulators. A production build cannot enable it by a flag alone.
class MentoringPilotConfig {
  MentoringPilotConfig._();
  static const enabled = bool.fromEnvironment('CERMATIFY_MENTORING_PILOT');
  static const projectId = 'demo-cermatify-pilot';
  static bool _localReady = false;
  static bool get available => enabled && _localReady;

  static void markLocalReady(String project, String host) {
    if (!enabled ||
        project != projectId ||
        !{'127.0.0.1', 'localhost', '10.0.2.2'}.contains(host)) {
      throw StateError('Pilot hanya untuk emulator lokal proyek demo.');
    }
    _localReady = true;
  }
}
