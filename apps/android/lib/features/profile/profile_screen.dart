import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_exception.dart';
import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/validators.dart';
import '../../core/widgets/cx_widgets.dart';
import '../auth/auth_repository.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _headline = TextEditingController();
  final _bio = TextEditingController();
  final _timezone = TextEditingController();
  bool _initialised = false;
  bool _saving = false;
  String? _error;
  String? _notice;

  @override
  void dispose() {
    _name.dispose();
    _headline.dispose();
    _bio.dispose();
    _timezone.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() {
      _saving = true;
      _error = null;
      _notice = null;
    });

    final repository = AuthRepository(
      ref.read(supabaseProvider),
      ref.read(apiClientProvider),
    );

    try {
      await repository.updateProfile(
        displayName: _name.text,
        headline: _headline.text,
        bio: _bio.text,
        timezone: _timezone.text,
      );
      ref.invalidate(profileProvider);
      if (mounted) setState(() => _notice = 'Profile saved.');
    } on ApiException catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (_) {
      if (mounted) setState(() => _error = 'We could not save your profile.');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(profileProvider);

    return ListView(
      padding: EdgeInsets.fromLTRB(
        20,
        16,
        20,
        28 + MediaQuery.viewInsetsOf(context).bottom,
      ),
      children: [
        Text(
          'Profile',
          style: Theme.of(context).textTheme.headlineSmall
              ?.copyWith(fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 4),
        Text(
          'Shown to other members.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: 20),
        profile.when(
          loading: () => const Padding(
            padding: EdgeInsets.symmetric(vertical: 40),
            child: Center(child: CircularProgressIndicator()),
          ),
          error: (error, _) => CxErrorState(
            message: 'We could not load your profile.',
            onRetry: () => ref.invalidate(profileProvider),
          ),
          data: (value) {
            if (value == null) {
              return const CxEmptyState(
                title: 'Signed out',
                message: 'Sign in to view your profile.',
              );
            }

            if (!_initialised) {
              _name.text = value.displayName;
              _headline.text = value.headline ?? '';
              _bio.text = value.bio ?? '';
              _timezone.text = value.timezone;
              _initialised = true;
            }

            return Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CxCard(
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 26,
                          backgroundColor: CxColors.primary.withValues(
                            alpha: 0.15,
                          ),
                          child: Text(
                            value.displayName.isEmpty
                                ? '?'
                                : value.displayName
                                      .trim()
                                      .split(RegExp(r'\s+'))
                                      .take(2)
                                      .map((p) => p[0].toUpperCase())
                                      .join(),
                            style: const TextStyle(
                              color: CxColors.primary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                value.displayName,
                                style: Theme.of(context).textTheme.titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w600),
                              ),
                              Text(
                                '@${value.username}',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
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
                  if (_notice != null) ...[
                    Text(
                      _notice!,
                      style: const TextStyle(
                        color: CxColors.primary,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  CxTextField(
                    controller: _name,
                    label: 'Display name',
                    validator: Validators.displayName,
                  ),
                  const SizedBox(height: 14),
                  CxTextField(
                    controller: _headline,
                    label: 'Headline',
                    hint: 'Security analyst focused on detection engineering',
                  ),
                  const SizedBox(height: 14),
                  CxTextField(
                    controller: _bio,
                    label: 'Bio',
                    maxLines: 4,
                    hint: 'What are you working on?',
                  ),
                  const SizedBox(height: 14),
                  CxTextField(
                    controller: _timezone,
                    label: 'Timezone',
                    helper: 'Used for reminders and schedules.',
                    validator: Validators.timezone,
                  ),
                  const SizedBox(height: 20),
                  CxButton(
                    label: 'Save profile',
                    loading: _saving,
                    onPressed: _save,
                  ),
                ],
              ),
            );
          },
        ),
      ],
    );
  }
}
