/// Client-side mirrors of the shared API contracts.
///
/// These exist for fast feedback only; the server validates everything again.
class Validators {
  const Validators._();

  static final RegExp _email = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');
  static final RegExp _username = RegExp(r'^[a-z0-9_]{3,30}$');

  static String? email(String? value) {
    final input = (value ?? '').trim();
    if (input.isEmpty) return 'Email is required.';
    if (!_email.hasMatch(input)) return 'Enter a valid email address.';
    if (input.length > 254) return 'That email is too long.';
    return null;
  }

  static String? password(String? value) {
    final input = value ?? '';
    if (input.isEmpty) return 'Password is required.';
    if (input.length < 10) return 'Use at least 10 characters.';
    if (input.length > 72) return 'Use at most 72 characters.';
    if (!RegExp(r'[a-z]').hasMatch(input)) return 'Include a lowercase letter.';
    if (!RegExp(r'[A-Z]').hasMatch(input)) {
      return 'Include an uppercase letter.';
    }
    if (!RegExp(r'[0-9]').hasMatch(input)) return 'Include a number.';
    return null;
  }

  static String? username(String? value) {
    final input = (value ?? '').trim();
    if (input.isEmpty) return null;
    if (!_username.hasMatch(input)) {
      return 'Use 3-30 lowercase letters, numbers or underscores.';
    }
    return null;
  }

  static String? displayName(String? value) {
    final input = (value ?? '').trim();
    if (input.isEmpty) return 'Your name is required.';
    if (input.length > 60) return 'Keep it under 60 characters.';
    return null;
  }

  static String? timezone(String? value) {
    final input = (value ?? '').trim();
    if (input.isEmpty) return 'Timezone is required.';
    if (input.length > 64) return 'That timezone is too long.';
    return null;
  }

  static bool isValid(String? value) => value == null || value.isEmpty;
}
