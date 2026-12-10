import 'package:cyberx_android/app.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('configuration error screen lists every problem', (tester) async {
    await tester.pumpWidget(
      const ConfigurationErrorApp(problems: ['SUPABASE_URL is not set.']),
    );

    expect(find.text('Configuration required'), findsOneWidget);
    expect(find.textContaining('SUPABASE_URL is not set.'), findsOneWidget);
  });
}
