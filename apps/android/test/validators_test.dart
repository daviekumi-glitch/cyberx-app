import 'package:cyberx_android/core/utils/validators.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('email validation', () {
    test('rejects empty and malformed addresses', () {
      expect(Validators.email(''), isNotNull);
      expect(Validators.email('not-an-email'), isNotNull);
      expect(Validators.email('a@b'), isNotNull);
    });

    test('accepts a normal address', () {
      expect(Validators.email('ada@cyberx.io'), isNull);
      expect(Validators.email('  ada@cyberx.io  '), isNull);
    });
  });

  group('password validation', () {
    test('enforces the shared policy', () {
      expect(Validators.password('short'), isNotNull);
      expect(Validators.password('alllowercase1'), isNotNull);
      expect(Validators.password('ALLUPPERCASE1'), isNotNull);
      expect(Validators.password('NoNumbersHere'), isNotNull);
      expect(Validators.password('Str0ngPassword'), isNull);
    });

    test('caps length at 72 characters', () {
      expect(Validators.password('A1${'a' * 80}'), isNotNull);
    });
  });

  group('username validation', () {
    test('allows empty because it is optional', () {
      expect(Validators.username(''), isNull);
    });

    test('rejects spaces, uppercase and short values', () {
      expect(Validators.username('Ada Lovelace'), isNotNull);
      expect(Validators.username('Ada'), isNotNull);
      expect(Validators.username('ab'), isNotNull);
    });

    test('accepts lowercase, numbers and underscores', () {
      expect(Validators.username('ada_lovelace_01'), isNull);
    });
  });

  test('display name and timezone are required', () {
    expect(Validators.displayName(''), isNotNull);
    expect(Validators.displayName('Ada Lovelace'), isNull);
    expect(Validators.timezone(''), isNotNull);
    expect(Validators.timezone('Africa/Blantyre'), isNull);
  });
}
