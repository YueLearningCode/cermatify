import 'package:cermatify/app/data/widgets/payment_checkout_widgets.dart';
import 'package:cermatify/app/data/widgets/payment_qr_code.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';

void main() {
  setUp(() => GoogleFonts.config.allowRuntimeFetching = false);

  for (final width in [320.0, 1024.0]) {
    testWidgets('latest QR and merchant details fit $width px at 200% text', (
      tester,
    ) async {
      tester.view.physicalSize = Size(width, 900);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: const TextScaler.linear(2)),
            child: child!,
          ),
          home: const Scaffold(
            body: SingleChildScrollView(
              padding: EdgeInsets.all(16),
              child: PaymentQrCard(
                amount: 25000,
                serviceName: 'Cermat Kuesioner',
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('CERMATIFY'), findsOneWidget);
      expect(find.text('NMID ID1026635396645'), findsOneWidget);
      final image = tester.widget<Image>(find.byType(Image));
      expect((image.image as AssetImage).assetName, PaymentQrCode.assetPath);
      final imageSize = tester.getSize(find.byType(Image));
      expect(imageSize.width, imageSize.height);
      expect(tester.takeException(), isNull);
    });
  }
}
