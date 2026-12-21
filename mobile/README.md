# BikeDex Admin (Flutter Android App)

Private dark-themed moderation app for reviewing motorcycles discovered by the BikeDex automation pipeline before promoting them from `pending_bikes` to `public.bikes`.

## Project Structure

```text
mobile/
  android/                  # Android Gradle & Manifest (INTERNET + POST_NOTIFICATIONS)
  lib/
    main.dart               # App entrypoint, Supabase & notification init
    theme/                  # Material 3 dark theme matching bike-dex.vercel.app
    models/                 # PendingBike (matching public.bikes schema) & ModerationLogEntry
    services/               # AppConfig, BackendHealthService, SupabaseModerationService,
                            # HistoryLogService, NotificationService
    screens/                # HomeShell, PendingQueueScreen, ReviewEditScreen,
                            # HistoryLogScreen, SettingsSheet
    widgets/                # BikeImageThumbnail, StatusBadge, ColdStartBanner, EmptyStateCard
```

## Setup & Run

> **Security:** Pass only your Supabase **anon** key via `--dart-define`. Never embed a `service_role` key inside mobile client code.

```bash
cd mobile
flutter pub get
flutter run \
  --dart-define=SUPABASE_URL=https://YOUR_PROJECT.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=YOUR_ANON_KEY \
  --dart-define=API_BASE_URL=https://bikedex.onrender.com \
  --dart-define=PENDING_TABLE=pending_bikes \
  --dart-define=BIKES_TABLE=bikes
```

## Supabase Integration Notes

- The live FastAPI backend at `https://bikedex.onrender.com` currently exposes read/recommend endpoints (`/api/health`, `/api/bikes`, `/api/recommend`). The app pings `/api/health` on launch with graceful Render cold-start handling.
- Moderation CRUD (`pending_bikes` → `public.bikes`) connects directly through `supabase_flutter`. Configure Row-Level Security (RLS) policies on `pending_bikes` and `bikes` for your authenticated admin user, and sign in via the Settings sheet in the app.
- When approving a bike, the app strips pending-only metadata (`id`, `status`, `created_at`, `updated_at`, `reviewed_at`, `admin_notes`, `moderation_status`), inserts the verified row into `public.bikes`, and either marks `status = 'approved'` (if a `status` column exists) or deletes the row from `pending_bikes`.

## Push Notifications (FCM) Scaffolding

Local notifications are wired via `flutter_local_notifications` with the `bikedex_pending_alerts` channel and `POST_NOTIFICATIONS` permission in `AndroidManifest.xml`.

To enable Firebase Cloud Messaging when Supabase inserts a new `pending_bikes` row:

1. Create a Firebase project and place `google-services.json` inside `mobile/android/app/`.
2. Uncomment `firebase_core` and `firebase_messaging` in `mobile/pubspec.yaml`.
3. Uncomment `id("com.google.gms.google-services")` in `mobile/android/app/build.gradle.kts`.
4. Forward `FirebaseMessaging.onMessage` / `onBackgroundMessage` payloads to `NotificationService.showPendingBikeAlert(...)`.

