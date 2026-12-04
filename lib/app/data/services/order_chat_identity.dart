/// The persisted order, rather than a route parameter or display name, is the
/// authority for the two participants in an order conversation.
String orderChatPartner(Map<String, dynamic> order, String currentUserId) {
  final student = order['userId']?.toString().trim() ?? '';
  final mentor = order['mentorId']?.toString().trim() ?? '';
  if (currentUserId.isEmpty ||
      student.isEmpty ||
      mentor.isEmpty ||
      student == mentor ||
      mentor == 'system') {
    throw StateError('Order tidak memiliki pasangan chat mentor yang valid.');
  }
  if (currentUserId == student) return mentor;
  if (currentUserId == mentor) return student;
  throw StateError('Anda bukan peserta order ini.');
}
