import 'package:cyberx_android/core/config/env.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('reports missing configuration instead of pretending to work', () {
    final problems = Env.validate();
    // Tests run without --dart-define, so both values are absent.
    expect(problems, isNotEmpty);
    expect(problems.join(' '), contains('SUPABASE_URL'));
    expect(problems.join(' '), contains('SUPABASE_ANON_KEY'));
  });

  test('isConfigured mirrors validate()', () {
    expect(Env.isConfigured, Env.validate().isEmpty);
  });
}
