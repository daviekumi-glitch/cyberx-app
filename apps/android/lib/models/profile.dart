import 'package:freezed_annotation/freezed_annotation.dart';

part 'profile.freezed.dart';
part 'profile.g.dart';

@freezed
abstract class Profile with _$Profile {
  const factory Profile({
    required String id,
    required String username,
    @JsonKey(name: 'display_name') required String displayName,
    @JsonKey(name: 'avatar_path') String? avatarPath,
    String? bio,
    String? headline,
    String? country,
    @Default('UTC') String timezone,
    @Default('en') String locale,
    @JsonKey(name: 'website_url') String? websiteUrl,
    @JsonKey(name: 'is_private') @Default(false) bool isPrivate,
    @JsonKey(name: 'onboarding_completed')
    @Default(false)
    bool onboardingCompleted,
    @JsonKey(name: 'created_at') required String createdAt,
    @JsonKey(name: 'updated_at') required String updatedAt,
  }) = _Profile;

  factory Profile.fromJson(Map<String, dynamic> json) =>
      _$ProfileFromJson(json);
}

@freezed
abstract class UserSettings with _$UserSettings {
  const factory UserSettings({
    @Default('dark') String theme,
    @Default('en') String language,
    @JsonKey(name: 'reduce_motion') @Default(false) bool reduceMotion,
    @JsonKey(name: 'email_notifications')
    @Default(true)
    bool emailNotifications,
    @JsonKey(name: 'push_notifications') @Default(true) bool pushNotifications,
    @JsonKey(name: 'marketing_emails') @Default(false) bool marketingEmails,
    @JsonKey(name: 'notification_digest')
    @Default('daily')
    String notificationDigest,
  }) = _UserSettings;

  factory UserSettings.fromJson(Map<String, dynamic> json) =>
      _$UserSettingsFromJson(json);
}
