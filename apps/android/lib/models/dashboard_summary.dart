class CourseProgress {
  const CourseProgress({
    required this.title,
    required this.progressPercent,
    required this.status,
  });

  final String title;
  final int progressPercent;
  final String status;
}

class NotificationItem {
  const NotificationItem({
    required this.title,
    required this.createdAt,
    required this.read,
  });

  final String title;
  final String createdAt;
  final bool read;
}

class DashboardSummary {
  const DashboardSummary({required this.courses, required this.notifications});

  final List<CourseProgress> courses;
  final List<NotificationItem> notifications;
}
