import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// Push & local notification scaffolding for BikeDex Admin.
///
/// Local alerts work out of the box on Android 13+.
/// To enable Firebase Cloud Messaging (FCM) push alerts when Supabase inserts
/// a new row into `pending_bikes`:
/// 1. Add `android/app/google-services.json` from Firebase Console.
/// 2. Uncomment `firebase_core` and `firebase_messaging` in `pubspec.yaml`.
/// 3. Uncomment the `com.google.gms.google-services` plugin in
///    `android/app/build.gradle.kts`.
/// 4. Wire `FirebaseMessaging.onMessage` / `onBackgroundMessage` into
///    `showPendingBikeAlert(...)` below.
class NotificationService {
  NotificationService._();

  static const String channelId = 'bikedex_pending_alerts';
  static const String channelName = 'Pending Bike Alerts';
  static const String channelDescription =
      'Notifications when the scraper adds a new motorcycle to pending_bikes.';

  static final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();

  static bool _initialized = false;

  static Future<void> initialize() async {
    if (_initialized) return;

    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const initSettings = InitializationSettings(android: androidSettings);

    await _plugin.initialize(initSettings);

    final androidImpl = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();

    await androidImpl?.createNotificationChannel(
      const AndroidNotificationChannel(
        channelId,
        channelName,
        description: channelDescription,
        importance: Importance.high,
      ),
    );

    // Requests POST_NOTIFICATIONS runtime permission on Android 13+.
    await androidImpl?.requestNotificationsPermission();
    _initialized = true;
  }

  /// Displays a local notification for a newly discovered pending motorcycle.
  static Future<void> showPendingBikeAlert({
    required String brand,
    required String model,
    int missingFields = 0,
  }) async {
    if (!_initialized) {
      await initialize();
    }

    final statusText = missingFields > 0
        ? '$missingFields field${missingFields == 1 ? '' : 's'} need manual input'
        : 'Ready for approval';

    const androidDetails = AndroidNotificationDetails(
      channelId,
      channelName,
      channelDescription: channelDescription,
      importance: Importance.high,
      priority: Priority.high,
    );

    await _plugin.show(
      DateTime.now().millisecondsSinceEpoch.remainder(100000),
      'New Pending Bike: $brand $model',
      statusText,
      const NotificationDetails(android: androidDetails),
    );
  }
}

