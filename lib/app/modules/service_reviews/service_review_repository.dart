import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'service_review_models.dart';

abstract interface class ServiceReviews {
  Future<ServiceReview?> readForOrder(String orderId);
  Future<void> save({
    required String orderId,
    required int rating,
    required String comment,
    required bool publicConsent,
    required String publicName,
    required int expectedRevision,
  });
  Future<void> withdraw(ServiceReview review);
  Stream<List<ServiceReview>> watchAdmin(String status, {int limit = 50});
  Stream<List<PublicTestimonial>> watchPublic();
  Future<void> moderate(
    ServiceReview review, {
    required bool publish,
    String note = '',
  });
}

class ServiceReviewRepository implements ServiceReviews {
  ServiceReviewRepository({FirebaseFirestore? firestore, FirebaseAuth? auth})
    : _db = firestore ?? FirebaseFirestore.instance,
      _auth = auth ?? FirebaseAuth.instance;
  final FirebaseFirestore _db;
  final FirebaseAuth _auth;
  String get _uid {
    final user = _auth.currentUser;
    if (user == null || user.isAnonymous) throw StateError('Login diperlukan.');
    return user.uid;
  }

  @override
  Future<ServiceReview?> readForOrder(String orderId) async {
    final uid = _uid;
    final lock = await _db.doc('orderReviewLocks/$orderId').get();
    if (!lock.exists) return null;
    if (lock.data()?['authorId'] != uid) {
      throw StateError('Ulasan bukan milik akun ini.');
    }
    final review = await _db
        .doc('serviceReviews/${lock.data()!['reviewId']}')
        .get();
    if (!review.exists) throw StateError('Ulasan belum dapat dimuat.');
    return ServiceReview.fromData(review.id, review.data()!);
  }

  @override
  Future<void> save({
    required String orderId,
    required int rating,
    required String comment,
    required bool publicConsent,
    required String publicName,
    required int expectedRevision,
  }) async {
    final uid = _uid, quote = comment.trim(), name = publicName.trim();
    validateServiceReview(
      rating: rating,
      comment: quote,
      publicConsent: publicConsent,
      publicName: name,
    );
    final lockRef = _db.doc('orderReviewLocks/$orderId');
    final newRef = _db.collection('serviceReviews').doc();
    await _db.runTransaction((tx) async {
      final order = await tx.get(_db.doc('orders/$orderId'));
      if (!order.exists || !canReviewOrder(order.data()!, uid)) {
        throw StateError(
          'Ulasan tersedia untuk order Anda yang sudah selesai.',
        );
      }
      final lock = await tx.get(lockRef);
      final reviewRef = lock.exists
          ? _db.doc('serviceReviews/${lock.data()!['reviewId']}')
          : newRef;
      final existing = lock.exists ? await tx.get(reviewRef) : null;
      final current = existing?.data();
      if ((current?['revision'] ?? 0) != expectedRevision) {
        throw StateError(
          'Ulasan berubah di perangkat lain. Tutup dan buka kembali formulir.',
        );
      }
      if (current != null && current['authorId'] != uid) {
        throw StateError('Akses ulasan ditolak.');
      }
      final data = <String, dynamic>{
        'orderId': orderId,
        'authorId': uid,
        'rating': rating,
        'comment': quote,
        'publicConsent': publicConsent,
        'publicName': name,
        'publicConsentAt': publicConsent ? FieldValue.serverTimestamp() : null,
        'moderationStatus': publicConsent ? 'pending' : 'private',
        'revision': expectedRevision + 1,
        'createdAt': current?['createdAt'] ?? FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
        'moderatedAt': null,
        'moderatedBy': '',
        'moderationNote': '',
      };
      tx.set(reviewRef, data);
      if (!lock.exists) {
        tx.set(lockRef, {
          'reviewId': reviewRef.id,
          'authorId': uid,
          'createdAt': FieldValue.serverTimestamp(),
        });
      } else {
        // Editing or withdrawing permission removes the published version in
        // the same transaction. Its new revision needs fresh moderation.
        tx.delete(_db.doc('publicTestimonials/${reviewRef.id}'));
      }
    });
  }

  @override
  Future<void> withdraw(ServiceReview review) async {
    final uid = _uid;
    await _db.runTransaction((tx) async {
      final ref = _db.doc('serviceReviews/${review.id}'),
          doc = await tx.get(ref);
      final data = doc.data();
      if (data == null ||
          data['authorId'] != uid ||
          data['revision'] != review.revision) {
        throw StateError('Ulasan berubah. Tutup dan buka kembali formulir.');
      }
      // Permission may be withdrawn even if the old order is later archived.
      tx.update(ref, {
        'publicConsent': false,
        'publicConsentAt': null,
        'moderationStatus': 'private',
        'revision': review.revision + 1,
        'updatedAt': FieldValue.serverTimestamp(),
        'moderatedAt': null,
        'moderatedBy': '',
        'moderationNote': '',
      });
      tx.delete(_db.doc('publicTestimonials/${review.id}'));
    });
  }

  @override
  Stream<List<ServiceReview>> watchAdmin(String status, {int limit = 50}) => _db
      .collection('serviceReviews')
      .where('moderationStatus', isEqualTo: status)
      .limit(limit)
      .snapshots()
      .map((snapshot) {
        final values = snapshot.docs
            .map((doc) => ServiceReview.fromData(doc.id, doc.data()))
            .toList();
        values.sort(
          (a, b) => (b.updatedAt ?? DateTime(1970)).compareTo(
            a.updatedAt ?? DateTime(1970),
          ),
        );
        return values;
      });
  @override
  Stream<List<PublicTestimonial>> watchPublic() => _db
      .collection('publicTestimonials')
      .orderBy('publishedAt', descending: true)
      .limit(12)
      .snapshots()
      .map(
        (snapshot) => snapshot.docs
            .map((doc) => PublicTestimonial.fromData(doc.id, doc.data()))
            .toList(),
      );
  @override
  Future<void> moderate(
    ServiceReview review, {
    required bool publish,
    String note = '',
  }) async {
    final uid = _uid;
    if (note.trim().length > 300) {
      throw const FormatException('Catatan admin maksimal 300 karakter.');
    }
    await _db.runTransaction((tx) async {
      final ref = _db.doc('serviceReviews/${review.id}'),
          doc = await tx.get(ref),
          data = doc.data();
      if (data == null ||
          data['revision'] != review.revision ||
          data['moderationStatus'] != review.status) {
        throw StateError('Ulasan berubah. Segarkan daftar sebelum meninjau.');
      }
      if (publish && data['publicConsent'] != true) {
        throw StateError('Pengguna belum mengizinkan publikasi.');
      }
      tx.update(ref, {
        'moderationStatus': publish ? 'approved' : 'rejected',
        'moderatedAt': FieldValue.serverTimestamp(),
        'moderatedBy': uid,
        'moderationNote': note.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
      final publicRef = _db.doc('publicTestimonials/${review.id}');
      if (publish) {
        tx.set(publicRef, {
          'rating': data['rating'],
          'quote': data['comment'],
          'displayName': data['publicName'],
          'revision': data['revision'],
          'publishedAt': FieldValue.serverTimestamp(),
        });
      } else {
        tx.delete(publicRef);
      }
    });
  }
}
