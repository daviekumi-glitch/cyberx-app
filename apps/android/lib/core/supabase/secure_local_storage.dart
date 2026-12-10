import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Stores the Supabase session in Android Keystore-backed encrypted storage
/// instead of plain shared preferences.
class SecureLocalStorage extends LocalStorage {
  SecureLocalStorage({FlutterSecureStorage? storage})
    : _storage =
          storage ??
          const FlutterSecureStorage(
            // AndroidOptions defaults to AES-GCM with RSA-OAEP key wrapping.
            aOptions: AndroidOptions(resetOnError: true),
          );

  final FlutterSecureStorage _storage;

  @override
  Future<void> initialize() async {}

  @override
  Future<String?> accessToken() => _storage.read(key: _accessTokenKey);

  @override
  Future<void> persistSession(String persistSessionString) =>
      _storage.write(key: _accessTokenKey, value: persistSessionString);

  @override
  Future<void> removePersistedSession() =>
      _storage.delete(key: _accessTokenKey);

  @override
  Future<bool> hasAccessToken() async =>
      await _storage.read(key: _accessTokenKey) != null;

  static const String _accessTokenKey = 'cyberx.supabase.session';
}
