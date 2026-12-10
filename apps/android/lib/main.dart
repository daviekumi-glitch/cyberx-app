import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app.dart';
import 'core/config/env.dart';
import 'core/supabase/supabase_bootstrap.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final problems = Env.validate();
  if (problems.isNotEmpty) {
    runApp(ConfigurationErrorApp(problems: problems));
    return;
  }

  try {
    await SupabaseBootstrap.ensureInitialised();
  } catch (error) {
    runApp(
      ConfigurationErrorApp(
        problems: ['Supabase failed to initialise: $error'],
      ),
    );
    return;
  }

  runApp(const ProviderScope(child: CyberXApp()));
}
