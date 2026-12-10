import 'package:cyberx_android/core/theme/app_theme.dart';
import 'package:cyberx_android/core/widgets/cx_widgets.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

Widget wrap(Widget child) => MaterialApp(
  theme: AppTheme.dark(),
  home: Scaffold(body: Center(child: child)),
);

void main() {
  testWidgets('renders its label and fires onPressed', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      wrap(CxButton(label: 'Sign in', onPressed: () => taps++)),
    );

    expect(find.text('Sign in'), findsOneWidget);
    await tester.tap(find.text('Sign in'));
    expect(taps, 1);
  });

  testWidgets('shows a spinner and blocks taps while loading', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      wrap(CxButton(label: 'Saving', loading: true, onPressed: () => taps++)),
    );

    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    await tester.tap(find.text('Saving'));
    expect(taps, 0);
  });

  testWidgets('secondary variant uses an outlined button', (tester) async {
    await tester.pumpWidget(
      wrap(
        CxButton(
          label: 'Cancel',
          variant: CxButtonVariant.secondary,
          onPressed: () {},
        ),
      ),
    );

    expect(find.byType(OutlinedButton), findsOneWidget);
  });
}
