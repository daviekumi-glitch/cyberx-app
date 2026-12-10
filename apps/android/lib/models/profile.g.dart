// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'profile.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Profile _$ProfileFromJson(Map<String, dynamic> json) => _Profile(
  id: json['id'] as String,
  username: json['username'] as String,
  displayName: json['display_name'] as String,
  avatarPath: json['avatar_path'] as String?,
  bio: json['bio'] as String?,
  headline: json['headline'] as String?,
  country: json['country'] as String?,
  timezone: json['timezone'] as String? ?? 'UTC',
  locale: json['locale'] as String? ?? 'en',
  websiteUrl: json['website_url'] as String?,
  isPrivate: json['is_private'] as bool? ?? false,
  onboardingCompleted: json['onboarding_completed'] as bool? ?? false,
  createdAt: json['created_at'] as String,
  updatedAt: json['updated_at'] as String,
);

Map<String, dynamic> _$ProfileToJson(_Profile instance) => <String, dynamic>{
  'id': instance.id,
  'username': instance.username,
  'display_name': instance.displayName,
  'avatar_path': instance.avatarPath,
  'bio': instance.bio,
  'headline': instance.headline,
  'country': instance.country,
  'timezone': instance.timezone,
  'locale': instance.locale,
  'website_url': instance.websiteUrl,
  'is_private': instance.isPrivate,
  'onboarding_completed': instance.onboardingCompleted,
  'created_at': instance.createdAt,
  'updated_at': instance.updatedAt,
};

_UserSettings _$UserSettingsFromJson(Map<String, dynamic> json) =>
    _UserSettings(
      theme: json['theme'] as String? ?? 'dark',
      language: json['language'] as String? ?? 'en',
      reduceMotion: json['reduce_motion'] as bool? ?? false,
      emailNotifications: json['email_notifications'] as bool? ?? true,
      pushNotifications: json['push_notifications'] as bool? ?? true,
      marketingEmails: json['marketing_emails'] as bool? ?? false,
      notificationDigest: json['notification_digest'] as String? ?? 'daily',
    );

Map<String, dynamic> _$UserSettingsToJson(_UserSettings instance) =>
    <String, dynamic>{
      'theme': instance.theme,
      'language': instance.language,
      'reduce_motion': instance.reduceMotion,
      'email_notifications': instance.emailNotifications,
      'push_notifications': instance.pushNotifications,
      'marketing_emails': instance.marketingEmails,
      'notification_digest': instance.notificationDigest,
    };
