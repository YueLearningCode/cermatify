import 'dart:convert';
import 'package:cloud_functions/cloud_functions.dart';
import 'package:firebase_core/firebase_core.dart';
import '../../data/services/mentoring_pilot_config.dart';
import 'mentoring_pilot_models.dart';

abstract class MentoringPilotRepository {
  Future<PilotSnapshot> load();
  Future<void> act(String action, Map<String, dynamic> values);
}

class FirebaseMentoringPilotRepository implements MentoringPilotRepository {
  Future<Map<String, dynamic>> _call(
    String action,
    Map<String, dynamic> values,
  ) async {
    if (!MentoringPilotConfig.available ||
        Firebase.app().options.projectId != MentoringPilotConfig.projectId) {
      throw StateError('Pilot belum aktif pada lingkungan lokal ini.');
    }
    final result =
        await FirebaseFunctions.instanceFor(region: 'asia-southeast2')
            .httpsCallable('mentoringPilot')
            .call<dynamic>({...values, 'action': action});
    return pilotMap(jsonDecode(jsonEncode(result.data)));
  }

  @override
  Future<PilotSnapshot> load() async =>
      PilotSnapshot(await _call('bootstrap', {}));
  @override
  Future<void> act(String action, Map<String, dynamic> values) async {
    await _call(action, values);
  }
}
