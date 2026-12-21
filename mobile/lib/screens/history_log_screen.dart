import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/moderation_log_entry.dart';
import '../theme/bikedex_theme.dart';
import '../widgets/empty_error_states.dart';
import '../widgets/status_badge.dart';

class HistoryLogScreen extends StatelessWidget {
  const HistoryLogScreen({
    super.key,
    required this.entries,
    required this.onClearHistory,
  });

  final List<ModerationLogEntry> entries;
  final VoidCallback onClearHistory;

  @override
  Widget build(BuildContext context) {
    final formatter = DateFormat('d MMM yyyy • h:mm a');

    return Scaffold(
      appBar: AppBar(
        title: const Text('History & Log'),
        actions: [
          if (entries.isNotEmpty)
            IconButton(
              tooltip: 'Clear local log',
              onPressed: () async {
                final confirmed = await showDialog<bool>(
                  context: context,
                  builder: (ctx) => AlertDialog(
                    backgroundColor: BikeDexColors.surface,
                    title: const Text('Clear Moderation Log?'),
                    content: const Text(
                      'This only clears the local on-device history list. '
                      'It does not affect Supabase data.',
                      style: TextStyle(color: BikeDexColors.textSecondary),
                    ),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.pop(ctx, false),
                        child: const Text('Cancel'),
                      ),
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: BikeDexColors.crimson,
                        ),
                        onPressed: () => Navigator.pop(ctx, true),
                        child: const Text('Clear'),
                      ),
                    ],
                  ),
                );
                if (confirmed == true) onClearHistory();
              },
              icon: const Icon(Icons.delete_outline_rounded),
            ),
        ],
      ),
      body: entries.isEmpty
          ? const EmptyStateCard(
              icon: Icons.history_rounded,
              title: 'No Moderation Activity Yet',
              subtitle:
                  'Approved and declined motorcycles will be logged here with timestamps.',
            )
          : ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
              itemCount: entries.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, index) {
                final entry = entries[index];
                final isApproved = entry.action == ModerationAction.approved;

                return Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 38,
                          height: 38,
                          decoration: BoxDecoration(
                            color: isApproved
                                ? BikeDexColors.emeraldSoft
                                : BikeDexColors.crimsonSoft,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(
                            isApproved
                                ? Icons.check_rounded
                                : Icons.close_rounded,
                            color: isApproved
                                ? BikeDexColors.emerald
                                : BikeDexColors.crimson,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                entry.displayTitle,
                                style: const TextStyle(
                                  color: BikeDexColors.textPrimary,
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                formatter.format(entry.timestamp),
                                style: const TextStyle(
                                  color: BikeDexColors.textMuted,
                                  fontSize: 12,
                                ),
                              ),
                              const SizedBox(height: 7),
                              Wrap(
                                spacing: 6,
                                runSpacing: 6,
                                children: [
                                  if (isApproved)
                                    StatusBadge.approved()
                                  else
                                    StatusBadge.declined(),
                                  if (entry.priceRange != null &&
                                      entry.priceRange!.isNotEmpty)
                                    StatusBadge(
                                      label: entry.priceRange!,
                                      color: BikeDexColors.textSecondary,
                                      backgroundColor: BikeDexColors.background,
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
    );
  }
}

