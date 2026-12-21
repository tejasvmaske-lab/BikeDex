import 'package:flutter/material.dart';
import '../services/backend_health_service.dart';
import '../theme/bikedex_theme.dart';

class ColdStartBanner extends StatelessWidget {
  const ColdStartBanner({
    super.key,
    required this.status,
    this.message,
    this.onRetry,
  });

  final BackendStatus status;
  final String? message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    if (status == BackendStatus.online) {
      return const SizedBox.shrink();
    }

    final isOffline = status == BackendStatus.offline;
    final isWaking = status == BackendStatus.wakingUp;

    final accent = isOffline ? BikeDexColors.crimson : BikeDexColors.amber;
    final bg = isOffline ? BikeDexColors.crimsonSoft : BikeDexColors.amberSoft;
    final text = isOffline
        ? (message ?? 'Backend unreachable. Tap retry to reconnect.')
        : isWaking
            ? 'Waking up Render API (cold start can take ~30–45s)…'
            : 'Checking Render API status…';

    return Container(
      margin: const EdgeInsets.fromLTRB(16, 4, 16, 12),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: accent.withValues(alpha: 0.4)),
      ),
      child: Row(
        children: [
          if (isOffline)
            Icon(Icons.cloud_off_rounded, size: 18, color: accent)
          else
            SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: accent,
              ),
            ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              text,
              style: TextStyle(
                color: accent,
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (isOffline && onRetry != null)
            TextButton(
              onPressed: onRetry,
              style: TextButton.styleFrom(
                foregroundColor: Colors.white,
                backgroundColor: accent.withValues(alpha: 0.25),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              child: const Text('Retry', style: TextStyle(fontSize: 12)),
            ),
        ],
      ),
    );
  }
}

