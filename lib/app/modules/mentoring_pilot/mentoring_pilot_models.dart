import 'package:intl/intl.dart';

Map<String, dynamic> pilotMap(dynamic value) =>
    Map<String, dynamic>.from(value as Map);
List<Map<String, dynamic>> pilotMaps(dynamic value) =>
    (value as List? ?? []).map(pilotMap).toList(growable: false);
String pilotDate(int milliseconds) =>
    '${DateFormat('dd MMM yyyy HH:mm', 'id_ID').format(DateTime.fromMillisecondsSinceEpoch(milliseconds, isUtc: true).add(const Duration(hours: 7)))} WIB';

/// Date-only inputs mean the end of that day in WIB; slot inputs use explicit WIB.
int? pilotParseWib(String input, {bool dateOnly = false}) {
  final pattern = dateOnly
      ? r'^\d{4}-\d{2}-\d{2}$'
      : r'^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$';
  if (!RegExp(pattern).hasMatch(input)) return null;
  final value = DateTime.tryParse(
    '${input.replaceFirst(' ', 'T')}${dateOnly ? 'T23:59:00' : ':00'}Z',
  );
  if (value == null ||
      DateFormat(dateOnly ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm').format(value) !=
          input) {
    return null;
  }
  return value.subtract(const Duration(hours: 7)).millisecondsSinceEpoch;
}

const pilotStatuses = {
  'requested': 'Menunggu keputusan mentor',
  'confirmed': 'Terkonfirmasi',
  'declined': 'Ditolak',
  'cancelled': 'Dibatalkan',
  'completed': 'Selesai — lanjutkan revisi',
  'no_show': 'Tidak hadir (no-show)',
};

String pilotRoleLabel(String role) =>
    const {
      'customer': 'Mahasiswa',
      'mentor': 'Mentor',
      'admin': 'Admin',
    }[role] ??
    'Pengguna';

class PilotBooking {
  PilotBooking(this.data);
  final Map<String, dynamic> data;
  String get id => data['id'] as String;
  String get status => data['status'] as String;
  String get studentId => data['studentId'] as String;
  String get mentorId => data['mentorId'] as String;
  int get startAtMs => (data['startAtMs'] as num).toInt();
  int get endAtMs => (data['endAtMs'] as num).toInt();
  List<Map<String, dynamic>> get steps => pilotMaps(data['steps']);
  bool get active => status == 'requested' || status == 'confirmed';
}

class PilotSnapshot {
  PilotSnapshot(this.data);
  final Map<String, dynamic> data;
  String get uid => data['uid'] as String;
  String get role => data['role'] as String;
  List<Map<String, dynamic>> get mentors => pilotMaps(data['mentors']);
  List<Map<String, dynamic>> get services => pilotMaps(data['services']);
  List<Map<String, dynamic>> get slots => pilotMaps(data['slots']);
  List<PilotBooking> get bookings =>
      pilotMaps(data['bookings']).map(PilotBooking.new).toList();
  List<Map<String, dynamic>> get feedback => pilotMaps(data['ownFeedback']);
  List<Map<String, dynamic>> get preparations =>
      pilotMaps(data['preparations']);
}
