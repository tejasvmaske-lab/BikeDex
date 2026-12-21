/// Runtime configuration injected via `--dart-define`.
///
/// Example:
/// ```bash
/// flutter run \
///   --dart-define=SUPABASE_URL=https://xxxx.supabase.co \
///   --dart-define=SUPABASE_ANON_KEY=eyJ...
/// ```
///
/// SECURITY: Never embed a Supabase `service_role` key inside mobile client code.
class AppConfig {
  AppConfig._();

  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: '',
  );

  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: '',
  );

  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://bikedex.onrender.com',
  );

  static const String pendingTable = String.fromEnvironment(
    'PENDING_TABLE',
    defaultValue: 'pending_bikes',
  );

  static const String bikesTable = String.fromEnvironment(
    'BIKES_TABLE',
    defaultValue: 'bikes',
  );

  static bool get isSupabaseConfigured =>
      supabaseUrl.trim().isNotEmpty && supabaseAnonKey.trim().isNotEmpty;
}

