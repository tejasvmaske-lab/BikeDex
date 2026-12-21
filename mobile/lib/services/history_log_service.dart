import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/moderation_log_entry.dart';

/// Persists recently approved/declined moderation actions locally on device.
class HistoryLogService {
  static const String _storageKey = 'bikedex_admin_moderation_history_v1';
  static const int _maxEntries = 100;

  Future<List<ModerationLogEntry>> loadEntries() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_storageKey);
    if (raw == null || raw.isEmpty) return [];

    try {
      final decoded = jsonDecode(raw) as List<dynamic>;
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(ModerationLogEntry.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ModerationLogEntry>> addEntry(ModerationLogEntry entry) async {
    final current = await loadEntries();
    final updated = [entry, ...current].take(_maxEntries).toList();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _storageKey,
      jsonEncode(updated.map((e) => e.toJson()).toList()),
    );
    return updated;
  }

  Future<void> clearAll() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_storageKey);
  }
}

