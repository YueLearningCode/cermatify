import 'package:cermatify/app/data/services/order_chat_identity.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:cermatify/app/routes/app_pages.dart';

void main() {
  test(
    'order context survives the URL while legacy support routes remain compatible',
    () {
      expect(Routes.chatRoom('mentor'), '/chat/mentor');
      expect(
        Routes.chatRoom('mentor', orderId: 'order1'),
        '/chat/mentor?orderId=order1',
      );
    },
  );
  const order = {'userId': 'student', 'mentorId': 'selected-mentor'};
  test(
    'the stored order resolves the selected mentor and student in either direction',
    () {
      expect(orderChatPartner(order, 'student'), 'selected-mentor');
      expect(orderChatPartner(order, 'selected-mentor'), 'student');
    },
  );
  test(
    'a route, outsider, system order or malformed order cannot select a different participant',
    () {
      expect(() => orderChatPartner(order, 'other-mentor'), throwsStateError);
      for (final invalid in <Map<String, dynamic>>[
        {},
        {'userId': 'student'},
        {'userId': 'student', 'mentorId': 'student'},
        {'userId': 'student', 'mentorId': 'system'},
      ]) {
        expect(() => orderChatPartner(invalid, 'student'), throwsStateError);
      }
    },
  );
}
