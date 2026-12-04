import 'package:cermatify/app/data/services/service_review_config.dart';
import 'package:cermatify/app/modules/order/views/order_history_view.dart';
import 'package:cermatify/app/modules/landing/widgets/review_preview_section.dart';
import 'package:cermatify/app/modules/service_reviews/admin_review_dialog.dart';
import 'package:cermatify/app/modules/service_reviews/public_review_section.dart';
import 'package:cermatify/app/modules/service_reviews/service_review_form.dart';
import 'package:cermatify/app/modules/service_reviews/service_review_models.dart';
import 'package:cermatify/app/modules/service_reviews/service_review_repository.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

const quote =
    'Sesi membantu saya memahami arah revisi dan menentukan langkah berikutnya.';

class FakeServiceReviews implements ServiceReviews {
  ServiceReview? current;
  List<PublicTestimonial> published = [];
  bool failSave = false;
  int saves = 0, withdrawals = 0;
  bool? decision;
  @override
  Future<ServiceReview?> readForOrder(String orderId) async => current;
  @override
  Future<void> save({
    required String orderId,
    required int rating,
    required String comment,
    required bool publicConsent,
    required String publicName,
    required int expectedRevision,
  }) async {
    if (failSave) {
      throw StateError(
        'Ulasan berubah di perangkat lain. Tutup dan buka kembali formulir.',
      );
    }
    saves++;
    current = ServiceReview(
      id: 'review',
      orderId: orderId,
      authorId: 'student',
      rating: rating,
      comment: comment,
      publicConsent: publicConsent,
      publicName: publicName,
      status: publicConsent ? 'pending' : 'private',
      revision: expectedRevision + 1,
    );
    published = [];
  }

  @override
  Future<void> withdraw(ServiceReview review) async {
    withdrawals++;
    current = ServiceReview(
      id: review.id,
      orderId: review.orderId,
      authorId: review.authorId,
      rating: review.rating,
      comment: review.comment,
      publicConsent: false,
      publicName: review.publicName,
      status: 'private',
      revision: review.revision + 1,
    );
    published = [];
  }

  @override
  Stream<List<ServiceReview>> watchAdmin(String status, {int limit = 50}) =>
      Stream.value(current?.status == status ? [current!] : []);
  @override
  Stream<List<PublicTestimonial>> watchPublic() => Stream.value(published);
  @override
  Future<void> moderate(
    ServiceReview review, {
    required bool publish,
    String note = '',
  }) async {
    decision = publish;
  }
}

Widget host(Widget child) => MaterialApp(
  home: Builder(
    builder: (context) => MediaQuery(
      data: MediaQuery.of(context).copyWith(disableAnimations: true),
      child: Scaffold(body: child),
    ),
  ),
);
Future<void> tap(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder.first);
  await tester.tap(finder.first);
  await tester.pumpAndSettle();
}

void main() {
  test(
    'reviews are local opt-in and only a completed order owner can enter',
    () {
      expect(ServiceReviewConfig.available, false);
      expect(ServiceReviewConfig.enabled, false);
      expect(
        () => ServiceReviewConfig.markLocalReady('cermatify', 'localhost'),
        throwsStateError,
      );
      final order = {'userId': 'student', 'status': 'completed'};
      expect(canReviewOrder(order, 'student'), true);
      expect(canReviewOrder(order, 'other'), false);
      expect(
        canReviewOrder({...order, 'status': 'progress'}, 'student'),
        false,
      );
      expect(canReviewOrder(order, ''), false);
    },
  );
  test(
    'public validation requires deliberate identity/quote; private ratings may omit a quote',
    () {
      validateServiceReview(
        rating: 1,
        comment: '',
        publicConsent: false,
        publicName: '',
      );
      for (final value in [0, 6]) {
        expect(
          () => validateServiceReview(
            rating: value,
            comment: quote,
            publicConsent: true,
            publicName: 'Alya',
          ),
          throwsFormatException,
        );
      }
      expect(
        () => validateServiceReview(
          rating: 5,
          comment: 'short',
          publicConsent: true,
          publicName: 'Alya',
        ),
        throwsFormatException,
      );
      expect(
        () => validateServiceReview(
          rating: 5,
          comment: quote,
          publicConsent: true,
          publicName: ' ',
        ),
        throwsFormatException,
      );
      expect(
        () => validateServiceReview(
          rating: 5,
          comment: 'x' * 601,
          publicConsent: false,
          publicName: '',
        ),
        throwsFormatException,
      );
    },
  );
  testWidgets(
    'form starts private and saves a rating without requiring publication',
    (tester) async {
      final repo = FakeServiceReviews();
      await tester.pumpWidget(
        host(ServiceReviewForm(orderId: 'order', repository: repo)),
      );
      await tester.pumpAndSettle();
      expect(
        tester
            .widget<CheckboxListTile>(
              find.byKey(const Key('service-review-consent')),
            )
            .value,
        false,
      );
      await tap(tester, find.byKey(const Key('service-review-save')));
      expect(find.text('Pilih nilai 1–5.'), findsOneWidget);
      expect(repo.saves, 0);
      await tap(tester, find.byKey(const ValueKey('service-review-star-2')));
      await tap(tester, find.byKey(const Key('service-review-save')));
      expect(repo.current!.rating, 2);
      expect(repo.current!.publicConsent, false);
      expect(repo.current!.status, 'private');
      expect(repo.published, isEmpty);
      expect(find.textContaining('Ulasan tersimpan.'), findsOneWidget);
    },
  );
  testWidgets(
    'public opt-in saves pending review; user can withdraw permission immediately',
    (tester) async {
      final repo = FakeServiceReviews();
      await tester.pumpWidget(
        host(ServiceReviewForm(orderId: 'order', repository: repo)),
      );
      await tester.pumpAndSettle();
      await tap(tester, find.byKey(const ValueKey('service-review-star-4')));
      await tester.enterText(
        find.byKey(const Key('service-review-comment')),
        quote,
      );
      await tap(tester, find.byKey(const Key('service-review-consent')));
      await tap(tester, find.byKey(const Key('service-review-save')));
      expect(repo.saves, 0);
      expect(find.textContaining('nama publik minimal'), findsOneWidget);
      await tester.enterText(
        find.byKey(const Key('service-review-public-name')),
        'Alya P.',
      );
      await tap(tester, find.byKey(const Key('service-review-save')));
      expect(repo.current!.status, 'pending');
      expect(repo.published, isEmpty);
      await tap(tester, find.text('Tarik izin publikasi'));
      expect(repo.withdrawals, 1);
      expect(repo.current!.publicConsent, false);
      expect(
        find.textContaining('Salinan publik telah dihapus'),
        findsOneWidget,
      );
    },
  );
  testWidgets(
    'a failed save preserves draft text and shows recovery instructions',
    (tester) async {
      final repo = FakeServiceReviews()..failSave = true;
      await tester.pumpWidget(
        host(ServiceReviewForm(orderId: 'order', repository: repo)),
      );
      await tester.pumpAndSettle();
      await tap(tester, find.byKey(const ValueKey('service-review-star-3')));
      await tester.enterText(
        find.byKey(const Key('service-review-comment')),
        quote,
      );
      await tap(tester, find.byKey(const Key('service-review-save')));
      expect(find.textContaining('perangkat lain'), findsOneWidget);
      expect(
        tester
            .widget<TextField>(find.byKey(const Key('service-review-comment')))
            .controller!
            .text,
        quote,
      );
    },
  );
  for (final width in [320.0, 900.0]) {
    testWidgets(
      'review action and real landing cards fit $width without fictional data',
      (tester) async {
        tester.view.physicalSize = Size(width, 1200);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        var opened = 0;
        await tester.pumpWidget(
          host(
            SingleChildScrollView(
              child: Column(
                children: [
                  OrderHistoryCard(
                    order: const {'id': 'order', 'price': 20000},
                    statusLabel: 'Selesai',
                    statusColor: Colors.blue,
                    onReview: () => opened++,
                  ),
                  const ReviewPreviewSection(
                    testimonials: [
                      PublicTestimonial(
                        id: 'review',
                        rating: 1,
                        quote: quote,
                        name: 'Alya P.',
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        await tap(
          tester,
          find.byKey(const ValueKey('service-review-order-order')),
        );
        expect(opened, 1);
        expect(find.text('Contoh fiktif'), findsNothing);
        expect(find.text('Pratinjau ulasan'), findsNothing);
        expect(find.text('Cerita pengguna Cermatify'), findsOneWidget);
        expect(find.text(quote), findsWidgets);
        await tap(tester, find.text('Baca ulasan'));
        expect(find.text('Ulasan Alya P.'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  }
  testWidgets(
    'empty real landing query never fills the section with dummy reviews',
    (tester) async {
      await tester.pumpWidget(
        host(PublicReviewSection(repository: FakeServiceReviews())),
      );
      await tester.pumpAndSettle();
      expect(find.text('Contoh fiktif'), findsNothing);
      expect(find.text('Aditya Pratama'), findsNothing);
    },
  );
  testWidgets(
    'admin may approve a consented low rating; private feedback has no publish action',
    (tester) async {
      final repo = FakeServiceReviews()
        ..current = const ServiceReview(
          id: 'review',
          orderId: 'order',
          authorId: 'student',
          rating: 1,
          comment: quote,
          publicConsent: true,
          publicName: 'Alya',
          status: 'pending',
          revision: 1,
        );
      await tester.pumpWidget(host(AdminReviewDialog(repository: repo)));
      await tester.pumpAndSettle();
      await tap(tester, find.text('Tinjau untuk publikasi'));
      await tap(tester, find.text('Tampilkan'));
      expect(repo.decision, true);
      repo.current = const ServiceReview(
        id: 'private',
        orderId: 'order',
        authorId: 'student',
        rating: 2,
        comment: quote,
        publicConsent: false,
        publicName: '',
        status: 'private',
        revision: 1,
      );
      await tap(tester, find.text('Privat'));
      expect(find.textContaining('Masukan privat'), findsWidgets);
      expect(find.text('Tinjau untuk publikasi'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );
}
