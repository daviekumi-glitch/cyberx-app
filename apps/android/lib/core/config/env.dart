/// Build-time configuration for the CyberX Android app.
///
/// Values are injected with `--dart-define` so no secret ever lives in the
/// repository. Only the publishable anon key belongs here.
class Env {
  const Env._();

  static const String supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
  );
  static const String siteUrl = String.fromEnvironment(
    'SITE_URL',
    defaultValue: 'https://cyberx.example',
  );

  /// Returns a list of human readable problems with the current build.
  static List<String> validate() {
    final problems = <String>[];
    if (supabaseUrl.isEmpty) {
      problems.add(
        'SUPABASE_URL is not set. Build with --dart-define=SUPABASE_URL=...',
      );
    } else if (!Uri.tryParse(supabaseUrl)!.hasScheme ||
        !supabaseUrl.startsWith('https://')) {
      problems.add('SUPABASE_URL must be an https URL.');
    }
    if (supabaseAnonKey.isEmpty) {
      problems.add(
        'SUPABASE_ANON_KEY is not set. Build with --dart-define=SUPABASE_ANON_KEY=...',
      );
    }
    return problems;
  }

  static bool get isConfigured => validate().isEmpty;
}
