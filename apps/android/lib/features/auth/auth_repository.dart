import 'package:supabase_flutter/supabase_flutter.dart';

import '../../core/api/api_client.dart';
import '../../core/api/api_exception.dart';
import '../../core/config/env.dart';

/// All authentication side effects live here so screens stay presentational.
class AuthRepository {
  const AuthRepository(this._client, this._api);

  final SupabaseClient _client;
  final ApiClient _api;

  Future<void> signIn({required String email, required String password}) async {
    try {
      await _client.auth.signInWithPassword(
        email: email.trim(),
        password: password,
      );
    } on AuthException catch (error) {
      if (error.message.toLowerCase().contains('email not confirmed')) {
        throw const ApiException(
          'email_unconfirmed',
          'Confirm your email address before signing in.',
        );
      }
      throw const ApiException(
        'invalid_credentials',
        'That email and password combination is not correct.',
      );
    }
  }

  Future<bool> signUp({
    required String email,
    required String password,
    required String displayName,
    String? username,
  }) async {
    try {
      final response = await _client.auth.signUp(
        email: email.trim(),
        password: password,
        data: {
          'display_name': displayName.trim(),
          if (username != null && username.trim().isNotEmpty)
            'username': username.trim(),
        },
        emailRedirectTo: '${Env.siteUrl}/auth/callback?next=/onboarding',
      );
      return response.session != null;
    } on AuthException catch (error) {
      if (error.message.toLowerCase().contains('already registered')) {
        throw const ApiException(
          'email_taken',
          'An account with that email already exists.',
        );
      }
      throw ApiException('signup_failed', error.message);
    }
  }

  Future<void> signOut() => _client.auth.signOut();

  Future<void> sendPasswordReset(String email) async {
    await _client.auth.resetPasswordForEmail(
      email.trim(),
      redirectTo: '${Env.siteUrl}/auth/callback?next=/reset-password',
    );
  }

  Future<void> updatePassword(String password) async {
    await _client.auth.updateUser(UserAttributes(password: password));
  }

  Future<void> updateProfile({
    required String displayName,
    String? headline,
    String? bio,
    String? timezone,
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) {
      throw const ApiException('unauthorized', 'Sign in to continue.');
    }

    await _client
        .from('profiles')
        .update({
          'display_name': displayName.trim(),
          'headline': (headline ?? '').trim().isEmpty ? null : headline!.trim(),
          'bio': (bio ?? '').trim().isEmpty ? null : bio!.trim(),
          if (timezone != null && timezone.trim().isNotEmpty)
            'timezone': timezone.trim(),
        })
        .eq('id', user.id);
  }

  Future<void> completeOnboarding({required String timezone}) async {
    final user = _client.auth.currentUser;
    if (user == null) {
      throw const ApiException('unauthorized', 'Sign in to continue.');
    }

    await _client
        .from('profiles')
        .update({'onboarding_completed': true, 'timezone': timezone})
        .eq('id', user.id);
  }

  Future<void> updateSettings({
    String? theme,
    bool? emailNotifications,
    bool? pushNotifications,
    bool? marketingEmails,
    String? digest,
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) {
      throw const ApiException('unauthorized', 'Sign in to continue.');
    }

    await _client
        .from('user_settings')
        .update({
          'theme': ?theme,
          'email_notifications': ?emailNotifications,
          'push_notifications': ?pushNotifications,
          'marketing_emails': ?marketingEmails,
          'notification_digest': ?digest,
        })
        .eq('user_id', user.id);
  }

  Future<void> deleteAccount() async {
    await _api.post('account', body: {'action': 'delete', 'confirm': 'DELETE'});
    await _client.auth.signOut();
  }
}
