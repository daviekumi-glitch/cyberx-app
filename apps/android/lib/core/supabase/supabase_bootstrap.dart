import 'package:supabase_flutter/supabase_flutter.dart';

import '../config/env.dart';
import 'secure_local_storage.dart';

/// Initialises the shared Supabase client once at startup.
class SupabaseBootstrap {
  const SupabaseBootstrap._();

  static bool _initialised = false;

  static Future<void> ensureInitialised() async {
    if (_initialised) return;
    if (!Env.isConfigured) {
      throw StateError(
        'Supabase is not configured: ${Env.validate().join(' ')}',
      );
    }

    await Supabase.initialize(
      url: Env.supabaseUrl,
      publishableKey: Env.supabaseAnonKey,
      authOptions: FlutterAuthClientOptions(
        autoRefreshToken: true,
        localStorage: SecureLocalStorage(),
      ),
    );
    _initialised = true;
  }

  static SupabaseClient get client {
    if (!_initialised) {
      throw StateError('Supabase has not been initialised yet.');
    }
    return Supabase.instance.client;
  }
}
