// ignore_for_file: constant_identifier_names

part of 'app_pages.dart';
// Uppercase route constants are retained for compatibility with Get CLI output.
// DO NOT EDIT. This is code generated via package:get_cli/get_cli.dart

abstract class Routes {
  Routes._();
  static const LANDING = _Paths.LANDING;
  static const PRIVACY = _Paths.PRIVACY;
  static const TERMS = _Paths.TERMS;
  static const DELETE_ACCOUNT = _Paths.DELETE_ACCOUNT;
  static const LEGACY_LANDING = _Paths.LEGACY_LANDING;
  static const HOME = _Paths.HOME;
  static const LOGIN = _Paths.LOGIN;
  static const REGISTER = _Paths.REGISTER;
  static const DASHBOARD = _Paths.DASHBOARD;
  static const ADMIN_DASHBOARD = _Paths.ADMIN_DASHBOARD;
  static const SPLASH = _Paths.SPLASH;
  static const CHAT = _Paths.CHAT;
  static const PROFILE = _Paths.PROFILE;
  static const KUESIONER = _Paths.KUESIONER;
  static const FAQ = _Paths.FAQ;
  static const PAPERLINK = _Paths.PAPERLINK;
  static const COMPLINK = _Paths.COMPLINK;
  static const SOURCELINK = _Paths.SOURCELINK;
  static const ORDER_HISTORY = _Paths.ORDER_HISTORY;
  static const ADMIN_KUESIONER = _Paths.ADMIN_KUESIONER;
  static const ADMIN_ORDERS = _Paths.ADMIN_ORDERS;
  static const ADMIN_WITHDRAW = _Paths.ADMIN_WITHDRAW;
  static const ADMIN_MODERATION = _Paths.ADMIN_MODERATION;
  static const ADMIN_USER_DETAIL = _Paths.ADMIN_USER_DETAIL;
  static const ADMIN_MENTOR_DETAIL = _Paths.ADMIN_MENTOR_DETAIL;
  static const EDIT_PROFILE = _Paths.EDIT_PROFILE;
  static const CHANGE_PASSWORD = _Paths.CHANGE_PASSWORD;
  static const CHAT_ROOM = _Paths.CHAT_ROOM;
  static const RESPONDENT_DATA = _Paths.RESPONDENT_DATA;
  static const KUESIONER_DETAIL = _Paths.KUESIONER_DETAIL;
  static const NOT_FOUND = _Paths.NOT_FOUND;

  static String adminUserDetail(String userId) =>
      '/admin/users/${Uri.encodeComponent(userId)}';

  static String adminMentorDetail(String mentorId) =>
      '/admin/mentors/${Uri.encodeComponent(mentorId)}';

  static String chatRoom(String partnerId, {String? orderId}) {
    final path = '/chat/${Uri.encodeComponent(partnerId)}';
    return orderId?.isNotEmpty == true
        ? '$path?orderId=${Uri.encodeComponent(orderId!)}'
        : path;
  }

  static String kuesionerDetail(String kuesionerId) =>
      '/kuesioner/${Uri.encodeComponent(kuesionerId)}';
}

abstract class _Paths {
  _Paths._();
  static const LANDING = '/';
  static const PRIVACY = '/privacy';
  static const TERMS = '/terms';
  static const DELETE_ACCOUNT = '/delete-account';
  static const LEGACY_LANDING = '/landing';
  static const HOME = '/home';
  static const LOGIN = '/login';
  static const REGISTER = '/register';
  static const DASHBOARD = '/dashboard';
  static const ADMIN_DASHBOARD = '/admin-dashboard';
  static const SPLASH = '/splash';
  static const CHAT = '/chat';
  static const PROFILE = '/profile';
  static const KUESIONER = '/kuesioner';
  static const FAQ = '/faq';
  static const PAPERLINK = '/paperlink';
  static const COMPLINK = '/complink';
  static const SOURCELINK = '/sourcelink';
  static const ORDER_HISTORY = '/order-history';
  static const ADMIN_KUESIONER = '/admin-kuesioner';
  static const ADMIN_ORDERS = '/admin/orders';
  static const ADMIN_WITHDRAW = '/admin/withdraw';
  static const ADMIN_MODERATION = '/admin/reports';
  static const ADMIN_USER_DETAIL = '/admin/users/:userId';
  static const ADMIN_MENTOR_DETAIL = '/admin/mentors/:mentorId';
  static const EDIT_PROFILE = '/profile/edit';
  static const CHANGE_PASSWORD = '/profile/change-password';
  static const CHAT_ROOM = '/chat/:partnerId';
  static const RESPONDENT_DATA = '/kuesioner/respondent-data';
  static const KUESIONER_DETAIL = '/kuesioner/:kuesionerId';
  static const NOT_FOUND = '/not-found';
}
