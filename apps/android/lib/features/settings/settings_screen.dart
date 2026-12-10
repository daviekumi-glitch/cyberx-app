import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/config/env.dart';
import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/cx_widgets.dart';
import '../auth/auth_repository.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _busy = false;
  String? _error;

  Future<void> _run(
    Future<void> Function(AuthRepository repository) action,
  ) async {
    setState(() {
      _busy = true;
      _error = null;
    });

    final repository = AuthRepository(
      ref.read(supabaseProvider),
      ref.read(apiClientProvider),
    );

    try {
      await action(repository);
      ref.invalidate(settingsProvider);
    } catch (_) {
      if (mounted) setState(() => _error = 'That change could not be saved.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _confirmDelete() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete your account?'),
        content: const Text(
          'Your account is deactivated immediately and permanently deleted after 30 days. This cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: CxColors.danger,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      await _run((repository) => repository.deleteAccount());
    }
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    final themeMode = ref.watch(themeModeProvider);

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
      children: [
        Text(
          'Settings',
          style: Theme.of(context).textTheme.headlineSmall
              ?.copyWith(fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 4),
        Text(
          'Preferences stored against your account.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: 20),
        if (_error != null) ...[
          Text(
            _error!,
            style: const TextStyle(color: CxColors.danger, fontSize: 13),
          ),
          const SizedBox(height: 12),
        ],
        CxCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Appearance',
                style: Theme.of(context).textTheme.titleSmall
                    ?.copyWith(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 10),
              SegmentedButton<ThemeMode>(
                segments: const [
                  ButtonSegment(value: ThemeMode.dark, label: Text('Dark')),
                  ButtonSegment(value: ThemeMode.light, label: Text('Light')),
                  ButtonSegment(value: ThemeMode.system, label: Text('System')),
                ],
                selected: {themeMode},
                onSelectionChanged: (selection) {
                  final mode = selection.first;
                  ref.read(themeModeProvider.notifier).set(mode);
                  final value = switch (mode) {
                    ThemeMode.dark => 'dark',
                    ThemeMode.light => 'light',
                    ThemeMode.system => 'system',
                  };
                  _run((repository) => repository.updateSettings(theme: value));
                },
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        settings.when(
          loading: () => const Padding(
            padding: EdgeInsets.symmetric(vertical: 24),
            child: Center(child: CircularProgressIndicator()),
          ),
          error: (error, _) => CxErrorState(
            message: 'We could not load your preferences.',
            onRetry: () => ref.invalidate(settingsProvider),
          ),
          data: (value) => CxCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Notifications',
                  style: Theme.of(context).textTheme.titleSmall
                      ?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 6),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Email notifications'),
                  subtitle: const Text('Course updates and account notices'),
                  value: value?.emailNotifications ?? true,
                  onChanged: _busy
                      ? null
                      : (checked) => _run(
                          (repository) => repository.updateSettings(
                            emailNotifications: checked,
                          ),
                        ),
                ),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Push notifications'),
                  subtitle: const Text('Requires a registered device'),
                  value: value?.pushNotifications ?? true,
                  onChanged: _busy
                      ? null
                      : (checked) => _run(
                          (repository) => repository.updateSettings(
                            pushNotifications: checked,
                          ),
                        ),
                ),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Product emails'),
                  subtitle: const Text('Occasional announcements'),
                  value: value?.marketingEmails ?? false,
                  onChanged: _busy
                      ? null
                      : (checked) => _run(
                          (repository) => repository.updateSettings(
                            marketingEmails: checked,
                          ),
                        ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        CxCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Account',
                style: Theme.of(context).textTheme.titleSmall
                    ?.copyWith(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              Text(
                'Backend: ${Uri.parse(Env.supabaseUrl).host}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 12),
              CxButton(
                label: 'Sign out',
                variant: CxButtonVariant.secondary,
                onPressed: () => _run((repository) => repository.signOut()),
              ),
              const SizedBox(height: 10),
              CxButton(
                label: 'Delete account',
                variant: CxButtonVariant.danger,
                onPressed: _busy ? null : _confirmDelete,
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Center(
          child: Text(
            'CyberX 0.1.0',
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ),
      ],
    );
  }
}
