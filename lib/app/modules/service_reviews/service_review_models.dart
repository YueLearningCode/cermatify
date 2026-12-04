import 'package:cloud_firestore/cloud_firestore.dart';

bool canReviewOrder(Map<String, dynamic> order, String uid) =>
    uid.isNotEmpty && order['userId'] == uid && order['status'] == 'completed';

class ServiceReview {
  const ServiceReview({
    required this.id,
    required this.orderId,
    required this.authorId,
    required this.rating,
    required this.comment,
    required this.publicConsent,
    required this.publicName,
    required this.status,
    required this.revision,
    this.moderationNote = '',
    this.updatedAt,
  });
  final String id,
      orderId,
      authorId,
      comment,
      publicName,
      status,
      moderationNote;
  final int rating, revision;
  final bool publicConsent;
  final DateTime? updatedAt;
  String get statusLabel => switch (status) {
    'private' => 'Disimpan privat',
    'pending' => 'Menunggu tinjauan admin',
    'approved' => 'Disetujui untuk landing page',
    'rejected' => 'Tidak ditampilkan',
    _ => 'Status belum tersedia',
  };
  factory ServiceReview.fromData(String id, Map<String, dynamic> data) =>
      ServiceReview(
        id: id,
        orderId: data['orderId'] as String,
        authorId: data['authorId'] as String,
        rating: data['rating'] as int,
        comment: data['comment'] as String,
        publicConsent: data['publicConsent'] as bool,
        publicName: data['publicName'] as String,
        status: data['moderationStatus'] as String,
        revision: data['revision'] as int,
        moderationNote: data['moderationNote'] as String? ?? '',
        updatedAt: (data['updatedAt'] as Timestamp?)?.toDate(),
      );
}

class PublicTestimonial {
  const PublicTestimonial({
    required this.id,
    required this.rating,
    required this.quote,
    required this.name,
  });
  final String id, quote, name;
  final int rating;
  factory PublicTestimonial.fromData(String id, Map<String, dynamic> data) =>
      PublicTestimonial(
        id: id,
        rating: data['rating'] as int,
        quote: data['quote'] as String,
        name: data['displayName'] as String,
      );
}

void validateServiceReview({
  required int rating,
  required String comment,
  required bool publicConsent,
  required String publicName,
}) {
  if (rating < 1 || rating > 5) throw const FormatException('Pilih nilai 1–5.');
  if (comment.length > 600) {
    throw const FormatException('Ulasan maksimal 600 karakter.');
  }
  if (publicName.length > 60) {
    throw const FormatException('Nama publik maksimal 60 karakter.');
  }
  if (publicConsent &&
      (comment.trim().length < 20 || publicName.trim().length < 2)) {
    throw const FormatException(
      'Untuk publikasi, isi ulasan minimal 20 karakter dan nama publik minimal 2 karakter.',
    );
  }
}
