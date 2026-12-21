import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'app_config.dart';

enum BackendStatus { checking, wakingUp, online, offline }

class BackendHealthResult {
  const BackendHealthResult({
    required this.status,
    this.totalBikes,
    this.message,
  });

  final BackendStatus status;
  final int? totalBikes;
  final String? message;
}

/// Pings the live FastAPI backend on Render (`GET /api/health`) and surfaces
/// cold-start states cleanly.
class BackendHealthService {
  BackendHealthService({http.Client? client})
      : _client = client ?? http.Client();

  final http.Client _client;

  Future<BackendHealthResult> checkHealth({
    Duration timeout = const Duration(seconds: 45),
    void Function(BackendStatus status)? onStatusChange,
  }) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/health');
    onStatusChange?.call(BackendStatus.checking);

    final wakeTimer = Timer(const Duration(seconds: 4), () {
      onStatusChange?.call(BackendStatus.wakingUp);
    });

    try {
      final response = await _client.get(uri).timeout(timeout);
      wakeTimer.cancel();

      if (response.statusCode == 200) {
        final decoded = jsonDecode(response.body);
        final total = decoded is Map<String, dynamic>
            ? (decoded['total_bikes'] as num?)?.toInt()
            : null;
        return BackendHealthResult(
          status: BackendStatus.online,
          totalBikes: total,
          message: 'API online',
        );
      }

      return BackendHealthResult(
        status: BackendStatus.offline,
        message: 'API returned HTTP ${response.statusCode}',
      );
    } on TimeoutException {
      wakeTimer.cancel();
      return const BackendHealthResult(
        status: BackendStatus.offline,
        message: 'Render cold start timed out. Tap Retry to wake the API.',
      );
    } catch (err) {
      wakeTimer.cancel();
      return BackendHealthResult(
        status: BackendStatus.offline,
        message: 'Unable to reach ${AppConfig.apiBaseUrl}: $err',
      );
    }
  }
}

