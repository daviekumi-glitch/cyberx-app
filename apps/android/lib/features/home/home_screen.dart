import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/cx_widgets.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(profileProvider);
    final dashboard = ref.watch(dashboardProvider);

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(profileProvider);
        ref.invalidate(dashboardProvider);
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
        children: [
          Row(
            children: [
              const Icon(
                Icons.shield_outlined,
                color: CxColors.primary,
                size: 26,
              ),
              const SizedBox(width: 8),
              Text('CyberX', style: Theme.of(context).textTheme.titleMedium),
            ],
          ),
          const SizedBox(height: 20),
          profile.when(
            loading: () => const LinearProgressIndicator(minHeight: 2),
            error: (error, _) => CxErrorState(
              message: 'We could not load your profile.',
              onRetry: () => ref.invalidate(profileProvider),
            ),
            data: (value) => Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Welcome back, ${value?.displayName.split(' ').first ?? 'there'}',
                  style: Theme.of(context).textTheme.headlineSmall
                      ?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 4),
                Text(
                  value == null
                      ? 'Your profile is still loading.'
                      : '@${value.username}',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                if (value != null && !value.onboardingCompleted) ...[
                  const SizedBox(height: 16),
                  CxCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Finish setting up',
                          style: Theme.of(context).textTheme.titleSmall
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Pick your goal and timezone so reminders work correctly.',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                        const SizedBox(height: 12),
                        CxButton(
                          label: 'Complete setup',
                          variant: CxButtonVariant.secondary,
                          onPressed: () => context.push('/onboarding'),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 22),
          dashboard.when(
            loading: () => const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Center(child: CircularProgressIndicator()),
            ),
            error: (error, _) => CxErrorState(
              message: 'Your dashboard could not be loaded.',
              onRetry: () => ref.invalidate(dashboardProvider),
            ),
            data: (summary) {
              if (summary == null) {
                return const CxEmptyState(
                  title: 'Signed out',
                  message: 'Sign in to see your courses and notifications.',
                );
              }

              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: CxStat(
                          label: 'Active courses',
                          value: '${summary.courses.length}',
                          caption: summary.courses.isEmpty
                              ? 'Nothing started yet'
                              : 'In progress',
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: CxStat(
                          label: 'Unread',
                          value:
                              '${summary.notifications.where((n) => !n.read).length}',
                          caption: 'Notifications',
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  const CxSectionTitle(title: 'Continue learning'),
                  const SizedBox(height: 12),
                  if (summary.courses.isEmpty)
                    const CxEmptyState(
                      title: 'No courses yet',
                      message: 'When you enrol in a course it will appear here with your progress.',
                    )
                  else
                    ...summary.courses.map(
                      (course) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: CxCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Text(
                                      course.title,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleSmall
                                          ?.copyWith(
                                            fontWeight: FontWeight.w600,
                                          ),
                                    ),
                                  ),
                                  Text(
                                    '${course.progressPercent}%',
                                    style: Theme.of(context)
                                        .textTheme
                                        .bodySmall,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 10),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(999),
                                child: LinearProgressIndicator(
                                  value: course.progressPercent / 100,
                                  minHeight: 6,
                                  backgroundColor: Theme.of(context)
                                      .colorScheme
                                      .surfaceContainerHighest,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  const SizedBox(height: 12),
                  const CxSectionTitle(title: 'Notifications'),
                  const SizedBox(height: 12),
                  if (summary.notifications.isEmpty)
                    const CxEmptyState(
                      title: 'Nothing new',
                      message: 'Account and platform notifications will appear here.',
                    )
                  else
                    ...summary.notifications.map(
                      (notification) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: CxCard(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 14,
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  notification.title,
                                  style: Theme.of(context).textTheme.bodyMedium,
                                ),
                              ),
                              if (!notification.read)
                                Container(
                                  height: 8,
                                  width: 8,
                                  decoration: const BoxDecoration(
                                    color: CxColors.primary,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}
