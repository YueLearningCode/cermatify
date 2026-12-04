import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../theme/app_colors.dart';

class PaymentQrCode extends StatelessWidget {
  const PaymentQrCode({super.key, this.size = 240});

  static const assetPath = 'assets/images/qris_cermatify.png';
  static const merchantName = 'CERMATIFY';
  static const nmid = 'ID1026635396645';

  final double size;

  @override
  Widget build(BuildContext context) => Column(
    mainAxisSize: MainAxisSize.min,
    children: [
      ConstrainedBox(
        constraints: BoxConstraints(maxWidth: size, maxHeight: size),
        child: AspectRatio(
          aspectRatio: 1,
          child: ColoredBox(
            color: Colors.white,
            child: Image.asset(
              assetPath,
              fit: BoxFit.contain,
              filterQuality: FilterQuality.none,
              semanticLabel: 'QRIS $merchantName, NMID $nmid',
            ),
          ),
        ),
      ),
      const SizedBox(height: 8),
      Text(
        merchantName,
        textAlign: TextAlign.center,
        style: GoogleFonts.poppins(
          color: AppColors.textPrimary,
          fontSize: 12,
          fontWeight: FontWeight.w700,
        ),
      ),
      const SizedBox(height: 3),
      Text(
        'NMID $nmid',
        textAlign: TextAlign.center,
        style: GoogleFonts.poppins(
          color: AppColors.textSecondary,
          fontSize: 10,
        ),
      ),
    ],
  );
}
