import 'package:flutter/material.dart';
import '../landing/widgets/review_preview_section.dart';
import 'service_review_repository.dart';
import 'service_review_models.dart';

class PublicReviewSection extends StatefulWidget {
  const PublicReviewSection({super.key, this.repository});
  final ServiceReviews? repository;
  @override
  State<PublicReviewSection> createState() => _PublicReviewSectionState();
}

class _PublicReviewSectionState extends State<PublicReviewSection> {
  late final Stream<List<PublicTestimonial>> _stream;
  @override
  void initState() {
    super.initState();
    _stream = (widget.repository ?? ServiceReviewRepository()).watchPublic();
  }

  @override
  Widget build(BuildContext context) => StreamBuilder<List<PublicTestimonial>>(
    stream: _stream,
    builder: (context, snapshot) {
      if (snapshot.hasError || !snapshot.hasData || snapshot.data!.isEmpty) {
        return const SizedBox.shrink();
      }
      return ReviewPreviewSection(testimonials: snapshot.data!);
    },
  );
}
