import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'screens/home_shell.dart';
import 'services/app_config.dart';
import 'services/notification_service.dart';
import 'theme/bikedex_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize local notification channel & Android 13+ permission prompt.
  await NotificationService.initialize();

  // Initialize Supabase only when env values are supplied via --dart-define.
  if (AppConfig.isSupabaseConfigured) {
    await Supabase.initialize(
      url: AppConfig.supabaseUrl,
      publishableKey: AppConfig.supabaseAnonKey,
    );
  }

  runApp(const BikeDexAdminApp());
}

class BikeDexAdminApp extends StatelessWidget {
  const BikeDexAdminApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BikeDex Admin',
      debugShowCheckedModeBanner: false,
      theme: buildBikeDexTheme(),
      home: const HomeShell(),
    );
  }
}

