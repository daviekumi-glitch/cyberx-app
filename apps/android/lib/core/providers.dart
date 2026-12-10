import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/dashboard_summary.dart';
import '../models/profile.dart';
import 'api/api_client.dart';
import 'supabase/supabase_bootstrap.dart';

final supabaseProvider = Provider<SupabaseClient>(
  (ref) => SupabaseBootstrap.client,
);

final authStateProvider = StreamProvider<AuthState>((ref) {
  final client = ref.watch(supabaseProvider);
  return client.auth.onAuthStateChange;
});

final currentUserProvider = Provider<User?>((ref) {
  ref.watch(authStateProvider);
  return ref.watch(supabaseProvider).auth.currentUser;
});

final apiClientProvider = Provider<ApiClient>(
  (ref) => ApiClient(supabase: ref.watch(supabaseProvider)),
);

/// Loads the signed-in member's profile. Returns null when signed out.
final profileProvider = FutureProvider<Profile?>((ref) async {
  final user = ref.watch(currentUserProvider);
  if (user == null) return null;

  final row = await ref
      .watch(supabaseProvider)
      .from('profiles')
      .select(
        'id, username, display_name, avatar_path, bio, headline, country, timezone, locale, '
        'website_url, is_private, onboarding_completed, created_at, updated_at',
      )
      .eq('id', user.id)
      .maybeSingle();

  if (row == null) return null;
  return Profile.fromJson(Map<String, dynamic>.from(row));
});

final settingsProvider = FutureProvider<UserSettings?>((ref) async {
  final user = ref.watch(currentUserProvider);
  if (user == null) return null;

  final row = await ref
      .watch(supabaseProvider)
      .from('user_settings')
      .select(
        'theme, language, reduce_motion, email_notifications, push_notifications, '
        'marketing_emails, notification_digest',
      )
      .eq('user_id', user.id)
      .maybeSingle();

  if (row == null) return null;
  return UserSettings.fromJson(Map<String, dynamic>.from(row));
});

final dashboardProvider = FutureProvider<DashboardSummary?>((ref) async {
  final user = ref.watch(currentUserProvider);
  if (user == null) return null;

  final client = ref.watch(supabaseProvider);
  final results = await Future.wait([
    client
        .from('course_enrollments')
        .select('id, progress_percent, status, courses!inner(title)')
        .eq('user_id', user.id)
        .order('last_activity_at', ascending: false)
        .limit(3),
    client
        .from('notifications')
        .select('id, title, created_at, read_at')
        .order('created_at', ascending: false)
        .limit(4),
  ]);

  final enrollments = (results[0] as List<dynamic>)
      .cast<Map<String, dynamic>>();
  final notifications = (results[1] as List<dynamic>)
      .cast<Map<String, dynamic>>();

  return DashboardSummary(
    courses: enrollments.map((row) {
      final course = Map<String, dynamic>.from(row['courses'] as Map);
      return CourseProgress(
        title: course['title'] as String? ?? 'Course',
        progressPercent: (row['progress_percent'] as num?)?.toInt() ?? 0,
        status: row['status'] as String? ?? 'active',
      );
    }).toList(),
    notifications: notifications
        .map(
          (row) => NotificationItem(
            title: row['title'] as String? ?? 'Notification',
            createdAt: row['created_at'] as String? ?? '',
            read: row['read_at'] != null,
          ),
        )
        .toList(),
  );
});

/// Local theme preference. The database copy is the source of truth for
/// "remember me across devices"; this keeps the UI responsive offline.
class ThemeController extends Notifier<ThemeMode> {
  @override
  ThemeMode build() => ThemeMode.dark;

  void set(ThemeMode mode) => state = mode;
}

final themeModeProvider = NotifierProvider<ThemeController, ThemeMode>(
  ThemeController.new,
);
