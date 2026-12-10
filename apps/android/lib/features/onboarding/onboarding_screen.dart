import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/api_exception.dart';
import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/validators.dart';
import '../../core/widgets/cx_widgets.dart';
import '../auth/auth_repository.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _timezone = TextEditingController();
  String _goal = 'foundations';
  bool _loading = false;
  String? _error;

  static const _goals = <String, String>{
    'foundations': 'Build security foundations',
    'offensive': 'Move into offensive security',
    'defensive': 'Sharpen defensive operations',
    'career': 'Prepare for a security role',
  };

  @override
  void initState() {
    super.initState();
    _timezone.text = DateTime.now().timeZoneName.isEmpty
        ? 'UTC'
        : _deviceTimezone();
  }

  String _deviceTimezone() {
    final offset = DateTime.now().timeZoneOffset;
    final sign = offset.isNegative ? '-' : '+';
    final hours = offset.inHours.abs().toString().padLeft(2, '0');
    final minutes = (offset.inMinutes.abs() % 60).toString().padLeft(2, '0');
    return 'UTC$sign$hours:$minutes';
  }

  @override
  void dispose() {
    _timezone.dispose();
    super.dispose();
  }

  Future<void> _finish() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() {
      _loading = true;
      _error = null;
    });

    final repository = AuthRepository(
      ref.read(supabaseProvider),
      ref.read(apiClientProvider),
    );

    try {
      await repository.completeOnboarding(timezone: _timezone.text.trim());
      ref.invalidate(profileProvider);
      if (mounted) context.go('/home');
    } on ApiException catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'We could not finish setup. Try again.');
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(profileProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Set up your account')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(
            24,
            8,
            24,
            24 + MediaQuery.viewInsetsOf(context).bottom,
          ),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Welcome${profile.value == null ? '' : ', ${profile.value!.displayName.split(' ').first}'}',
                      style: Theme.of(context).textTheme.headlineSmall
                          ?.copyWith(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Tell us what you are here for so we can point you at the right path.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 24),
                    if (_error != null) ...[
                      Text(
                        _error!,
                        style: const TextStyle(
                          color: CxColors.danger,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 12),
                    ],
                    Text(
                      'Your goal',
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 10),
                    ..._goals.entries.map(
                      (entry) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: RadioListTile<String>(
                          value: entry.key,
                          // ignore: deprecated_member_use
                          groupValue: _goal,
                          // ignore: deprecated_member_use
                          onChanged: (value) =>
                              setState(() => _goal = value ?? _goal),
                          title: Text(entry.value),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                            side: BorderSide(
                              color: Theme.of(context).colorScheme.outline,
                            ),
                          ),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 2,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    CxTextField(
                      controller: _timezone,
                      label: 'Timezone',
                      helper: 'Used for reminders and schedules.',
                      validator: Validators.timezone,
                    ),
                    const SizedBox(height: 20),
                    CxButton(
                      label: 'Enter CyberX',
                      loading: _loading,
                      onPressed: _finish,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
