import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'app/data/services/session_state.dart';
import 'app/data/services/temporary_attachment_config.dart';
import 'app/data/services/service_review_config.dart';
import 'app/routes/app_pages.dart';

/// Isolated attachment preview. Does not enable the mentoring pilot or change
/// the release entrypoint, Firebase production options, billing or signing.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (!TemporaryAttachmentConfig.enabled) {
    throw StateError('Aktifkan flag lampiran sementara untuk pratinjau lokal.');
  }
  GoogleFonts.config.allowRuntimeFetching = false;
  await Firebase.initializeApp(
    options: const FirebaseOptions(
      apiKey: 'demo-cermatify-pilot-local-api-key',
      appId: '1:1234567890:web:localmentoringpilot',
      messagingSenderId: '1234567890',
      projectId: 'demo-cermatify-pilot',
      authDomain: 'demo-cermatify-pilot.firebaseapp.com',
    ),
  );
  await FirebaseAuth.instance.useAuthEmulator('localhost', 9099);
  FirebaseFirestore.instance.settings = const Settings(
    persistenceEnabled: false,
  );
  FirebaseFirestore.instance.useFirestoreEmulator('localhost', 8080);
  TemporaryAttachmentConfig.markLocalReady(
    Firebase.app().options.projectId,
    'localhost',
  );
  if (ServiceReviewConfig.enabled) {
    ServiceReviewConfig.markLocalReady(
      Firebase.app().options.projectId,
      'localhost',
    );
  }
  await SessionState.initialize();
  await initializeDateFormatting('id_ID');
  runApp(
    GetMaterialApp(
      title: 'Cermatify — Lampiran sementara lokal',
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
