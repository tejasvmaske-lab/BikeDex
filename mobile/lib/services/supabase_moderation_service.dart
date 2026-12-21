import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/pending_bike.dart';
import 'app_config.dart';

class ModerationException implements Exception {
  ModerationException(this.message);
  final String message;

  @override
  String toString() => message;
}

/// Handles all moderation reads/writes directly against Supabase.
///
/// Requires `SUPABASE_URL` and `SUPABASE_ANON_KEY` via `--dart-define`.
/// Uses Row-Level Security (RLS) policies for an authenticated admin session.
class SupabaseModerationService {
  SupabaseModerationService({SupabaseClient? client}) : _overrideClient = client;

  final SupabaseClient? _overrideClient;

  SupabaseClient get _client {
    if (_overrideClient != null) return _overrideClient;
    if (!AppConfig.isSupabaseConfigured) {
      throw ModerationException(
        'Supabase credentials are missing. Run with '
        '--dart-define=SUPABASE_URL=... and --dart-define=SUPABASE_ANON_KEY=...',
      );
    }
    return Supabase.instance.client;
  }

  /// Fetches all unreviewed entries from `pending_bikes`.
  Future<List<PendingBike>> fetchPendingBikes() async {
    try {
      final response = await _client
          .from(AppConfig.pendingTable)
          .select('*')
          .order('created_at', ascending: false);

      final rows = (response as List<dynamic>)
          .whereType<Map<String, dynamic>>()
          .map(PendingBike.fromMap)
          .where((bike) {
            final status = (bike.status ?? 'pending').trim().toLowerCase();
            return status.isEmpty ||
                status == 'pending' ||
                status == 'unreviewed' ||
                status == 'needs_review';
          })
          .toList();

      return rows;
    } on PostgrestException catch (err) {
      // Fallback if the table does not have a `created_at` column yet.
      if (err.message.toLowerCase().contains('created_at')) {
        final fallback =
            await _client.from(AppConfig.pendingTable).select('*');
        return (fallback as List<dynamic>)
            .whereType<Map<String, dynamic>>()
            .map(PendingBike.fromMap)
            .where((bike) {
              final status = (bike.status ?? 'pending').trim().toLowerCase();
              return status.isEmpty ||
                  status == 'pending' ||
                  status == 'unreviewed' ||
                  status == 'needs_review';
            })
            .toList();
      }
      throw ModerationException('Supabase error: ${err.message}');
    } catch (err) {
      if (err is ModerationException) rethrow;
      throw ModerationException('Failed to load pending bikes: $err');
    }
  }

  /// Saves manual field edits back into `pending_bikes`.
  Future<PendingBike> saveChanges(
    PendingBike bike,
    Map<String, dynamic> updates,
  ) async {
    if (bike.id == null) {
      throw ModerationException('Cannot save: pending bike row has no id.');
    }

    try {
      final response = await _client
          .from(AppConfig.pendingTable)
          .update(updates)
          .eq('id', bike.id)
          .select()
          .single();

      return PendingBike.fromMap(Map<String, dynamic>.from(response));
    } on PostgrestException catch (err) {
      throw ModerationException('Failed to save changes: ${err.message}');
    } catch (err) {
      if (err is ModerationException) rethrow;
      throw ModerationException('Failed to save changes: $err');
    }
  }

  /// Promotes a verified bike into `public.bikes` and removes/marks it approved
  /// in `pending_bikes`.
  Future<void> approveAndPublish(
    PendingBike bike,
    Map<String, dynamic> editedFields,
  ) async {
    final merged = bike.copyWithRaw(editedFields);
    final productionPayload = merged.toProductionBikePayload();

    try {
      await _client.from(AppConfig.bikesTable).insert(productionPayload);
    } on PostgrestException catch (err) {
      throw ModerationException(
        'Failed to publish to ${AppConfig.bikesTable}: ${err.message}',
      );
    }

    if (bike.id == null) return;

    // Prefer marking status='approved' if the column exists; otherwise delete.
    try {
      if (bike.raw.containsKey('status')) {
        await _client
            .from(AppConfig.pendingTable)
            .update({
              'status': 'approved',
              if (bike.raw.containsKey('reviewed_at'))
                'reviewed_at': DateTime.now().toUtc().toIso8601String(),
            })
            .eq('id', bike.id);
      } else {
        await _client.from(AppConfig.pendingTable).delete().eq('id', bike.id);
      }
    } on PostgrestException catch (err) {
      throw ModerationException(
        'Published to ${AppConfig.bikesTable}, but failed to clear pending row: ${err.message}',
      );
    }
  }

  /// Declines a pending bike (marks `status='declined'` or deletes the row).
  Future<void> declineBike(PendingBike bike, {String? reason}) async {
    if (bike.id == null) {
      throw ModerationException('Cannot decline: pending bike row has no id.');
    }

    try {
      if (bike.raw.containsKey('status')) {
        await _client
            .from(AppConfig.pendingTable)
            .update({
              'status': 'declined',
              if (bike.raw.containsKey('reviewed_at'))
                'reviewed_at': DateTime.now().toUtc().toIso8601String(),
              if (reason != null &&
                  reason.trim().isNotEmpty &&
                  bike.raw.containsKey('admin_notes'))
                'admin_notes': reason.trim(),
            })
            .eq('id', bike.id);
      } else {
        await _client.from(AppConfig.pendingTable).delete().eq('id', bike.id);
      }
    } on PostgrestException catch (err) {
      throw ModerationException('Failed to decline bike: ${err.message}');
    }
  }

  /// Optional admin email/password authentication via Supabase Auth.
  Future<void> signInWithEmail({
    required String email,
    required String password,
  }) async {
    try {
      await _client.auth.signInWithPassword(email: email, password: password);
    } on AuthException catch (err) {
      throw ModerationException(err.message);
    }
  }

  Future<void> signOut() async {
    if (!AppConfig.isSupabaseConfigured) return;
    await _client.auth.signOut();
  }

  User? get currentUser =>
      AppConfig.isSupabaseConfigured ? _client.auth.currentUser : null;

  /// Subscribes to live INSERT/UPDATE/DELETE changes on `pending_bikes` using
  /// Supabase Realtime so newly scraped motorcycles appear immediately.
  RealtimeChannel? subscribeToPendingChanges({
    required void Function(PendingBike insertedBike) onInsert,
    required void Function() onAnyChange,
  }) {
    if (!AppConfig.isSupabaseConfigured && _overrideClient == null) {
      return null;
    }

    final channel = _client
        .channel('bikedex_${AppConfig.pendingTable}_changes')
        .onPostgresChanges(
          event: PostgresChangeEvent.insert,
          schema: 'public',
          table: AppConfig.pendingTable,
          callback: (payload) {
            final record = payload.newRecord;
            if (record.isNotEmpty) {
              onInsert(PendingBike.fromMap(Map<String, dynamic>.from(record)));
            }
            onAnyChange();
          },
        )
        .onPostgresChanges(
          event: PostgresChangeEvent.update,
          schema: 'public',
          table: AppConfig.pendingTable,
          callback: (_) => onAnyChange(),
        )
        .onPostgresChanges(
          event: PostgresChangeEvent.delete,
          schema: 'public',
          table: AppConfig.pendingTable,
          callback: (_) => onAnyChange(),
        )
        .subscribe();

    return channel;
  }

  Future<void> unsubscribeChannel(RealtimeChannel? channel) async {
    if (channel == null) return;
    if (!AppConfig.isSupabaseConfigured && _overrideClient == null) return;
    await _client.removeChannel(channel);
  }
}

