import 'package:flutter/material.dart';
import '../theme/bikedex_theme.dart';

class StatusBadge extends StatelessWidget {
  const StatusBadge({
    super.key,
    required this.label,
    required this.color,
    required this.backgroundColor,
    this.icon,
  });

  factory StatusBadge.missingFields(int count) {
    return StatusBadge(
      label: '$count field${count == 1 ? '' : 's'} missing',
      color: BikeDexColors.amber,
      backgroundColor: BikeDexColors.amberSoft,
      icon: Icons.warning_amber_rounded,
    );
  }

  factory StatusBadge.ready() {
    return const StatusBadge(
      label: 'Ready',
      color: BikeDexColors.emerald,
      backgroundColor: BikeDexColors.emeraldSoft,
      icon: Icons.check_circle_outline_rounded,
    );
  }

  factory StatusBadge.approved() {
    return const StatusBadge(
      label: 'Approved',
      color: BikeDexColors.emerald,
      backgroundColor: BikeDexColors.emeraldSoft,
      icon: Icons.verified_rounded,
    );
  }

  factory StatusBadge.declined() {
    return const StatusBadge(
      label: 'Declined',
      color: BikeDexColors.crimson,
      backgroundColor: BikeDexColors.crimsonSoft,
      icon: Icons.cancel_outlined,
    );
  }

  final String label;
  final Color color;
  final Color backgroundColor;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: color),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              color: color,
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.1,
            ),
          ),
        ],
      ),
    );
  }
}

