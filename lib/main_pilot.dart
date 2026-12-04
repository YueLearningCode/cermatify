import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:cloud_functions/cloud_functions.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'app/data/services/mentoring_pilot_config.dart';
import 'app/data/services/session_state.dart';
import 'app/routes/app_pages.dart';

/// Local development only. The release entrypoint and Play Billing are untouched.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  const host = String.fromEnvironment(
    'CERMATIFY_PILOT_HOST',
    defaultValue: '127.0.0.1',
  );
  if (!MentoringPilotConfig.enabled ||
      !{'127.0.0.1', 'localhost', '10.0.2.2'}.contains(host)) {
    throw StateError('Gunakan flag pilot dan emulator lokal.');
  }
  GoogleFonts.config.allowRuntimeFetching = false;
  await Firebase.initializeApp(
    options: const FirebaseOptions(
      apiKey: 'demo-cermatify-pilot-local-api-key',
      appId: '1:1234567890:web:localmentoringpilot',
      messagingSenderId: '1234567890',
      projectId: MentoringPilotConfig.projectId,
      authDomain: 'demo-cermatify-pilot.firebaseapp.com',
    ),
  );
  await FirebaseAuth.instance.useAuthEmulator(host, 9099);
  FirebaseFirestore.instance.settings = const Settings(
    persistenceEnabled: false,
  );
  FirebaseFirestore.instance.useFirestoreEmulator(host, 8080);
  FirebaseFunctions.instanceFor(
    region: 'asia-southeast2',
  ).useFunctionsEmulator(host, 5001);
  MentoringPilotConfig.markLocalReady(Firebase.app().options.projectId, host);
  await SessionState.initialize();
  await initializeDateFormatting('id_ID');
  runApp(
    GetMaterialApp(
      title: 'Cermatify — Pilot lokal',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        fontFamily: 'Poppins',
        useMaterial3: false,
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1E88E5)),
      ),
      initialRoute: AppPages.INITIAL,
      getPages: AppPages.routes,
      unknownRoute: AppPages.unknownRoute,
    ),
  );
}
