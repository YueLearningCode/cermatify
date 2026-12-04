import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';

void main() {
  testWidgets('all Poppins weights used by the app load without HTTP', (
    tester,
  ) async {
    final previous = GoogleFonts.config.allowRuntimeFetching;
    GoogleFonts.config.allowRuntimeFetching = false;
    addTearDown(() => GoogleFonts.config.allowRuntimeFetching = previous);

    await tester.pumpWidget(
      MaterialApp(
        home: Column(
          children: [
            for (final weight in [
              FontWeight.w300,
              FontWeight.w400,
              FontWeight.w500,
              FontWeight.w600,
              FontWeight.w700,
              FontWeight.w800,
              FontWeight.w900,
            ])
              Text('Cermatify', style: GoogleFonts.poppins(fontWeight: weight)),
          ],
        ),
      ),
    );
    await tester.runAsync(() async => GoogleFonts.pendingFonts());
    await tester.pump();

    expect(tester.takeException(), isNull);
    expect(find.text('Cermatify'), findsNWidgets(7));
  });
}
