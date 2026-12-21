import 'package:flutter/material.dart';
import '../models/pending_bike.dart';
import '../services/app_config.dart';
import '../services/backend_health_service.dart';
import '../theme/bikedex_theme.dart';
import '../widgets/bike_image_thumbnail.dart';
import '../widgets/cold_start_banner.dart';
import '../widgets/empty_error_states.dart';
import '../widgets/status_badge.dart';

enum QueueFilter { all, needsInput, ready }

class PendingQueueScreen extends StatefulWidget {
  const PendingQueueScreen({
    super.key,
    required this.bikes,
    required this.isLoading,
    required this.errorMessage,
    required this.backendStatus,
    required this.backendMessage,
    required this.onRefresh,
    required this.onRetryBackend,
    required this.onSelectBike,
    required this.onOpenSettings,
  });

  final List<PendingBike> bikes;
  final bool isLoading;
  final String? errorMessage;
  final BackendStatus backendStatus;
  final String? backendMessage;
  final Future<void> Function() onRefresh;
  final VoidCallback onRetryBackend;
  final Future<void> Function(PendingBike bike) onSelectBike;
  final VoidCallback onOpenSettings;

  @override
  State<PendingQueueScreen> createState() => _PendingQueueScreenState();
}

class _PendingQueueScreenState extends State<PendingQueueScreen> {
  QueueFilter _filter = QueueFilter.all;

  List<PendingBike> get _filteredBikes {
    switch (_filter) {
      case QueueFilter.needsInput:
        return widget.bikes.where((b) => !b.isReady).toList();
      case QueueFilter.ready:
        return widget.bikes.where((b) => b.isReady).toList();
      case QueueFilter.all:
        return widget.bikes;
    }
  }

  int get _needsInputCount => widget.bikes.where((b) => !b.isReady).length;
  int get _readyCount => widget.bikes.where((b) => b.isReady).length;

  @override
  Widget build(BuildContext context) {
    final filtered = _filteredBikes;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [BikeDexColors.primary, BikeDexColors.primaryBright],
                ),
                borderRadius: BorderRadius.circular(9),
              ),
              child: const Icon(Icons.two_wheeler_rounded,
                  size: 18, color: Colors.white),
            ),
            const SizedBox(width: 10),
            const Text('Pending Queue'),
          ],
        ),
        actions: [
          IconButton(
            onPressed: widget.onRefresh,
            tooltip: 'Refresh queue',
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            onPressed: widget.onOpenSettings,
            tooltip: 'Connection & alerts',
            icon: const Icon(Icons.tune_rounded),
          ),
        ],
      ),
      body: Column(
        children: [
          ColdStartBanner(
            status: widget.backendStatus,
            message: widget.backendMessage,
            onRetry: widget.onRetryBackend,
          ),
          // Filter chip bar
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                _buildFilterChip(
                  filter: QueueFilter.all,
                  label: 'All (${widget.bikes.length})',
                ),
                const SizedBox(width: 8),
                _buildFilterChip(
                  filter: QueueFilter.needsInput,
                  label: 'Needs Input ($_needsInputCount)',
                  accentColor: BikeDexColors.amber,
                ),
                const SizedBox(width: 8),
                _buildFilterChip(
                  filter: QueueFilter.ready,
                  label: 'Ready ($_readyCount)',
                  accentColor: BikeDexColors.emerald,
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: RefreshIndicator(
              color: BikeDexColors.primaryBright,
              backgroundColor: BikeDexColors.surfaceElevated,
              onRefresh: widget.onRefresh,
              child: _buildBody(filtered),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChip({
    required QueueFilter filter,
    required String label,
    Color? accentColor,
  }) {
    final selected = _filter == filter;
    return FilterChip(
      selected: selected,
      showCheckmark: false,
      label: Text(label),
      selectedColor: accentColor != null
          ? accentColor.withValues(alpha: 0.16)
          : BikeDexColors.primarySoft,
      side: BorderSide(
        color: selected
            ? (accentColor ?? BikeDexColors.primaryBright)
            : BikeDexColors.border,
      ),
      labelStyle: TextStyle(
        color: selected
            ? (accentColor ?? const Color(0xFFDDD6FE))
            : BikeDexColors.textSecondary,
        fontSize: 12.5,
        fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
      ),
      onSelected: (_) => setState(() => _filter = filter),
    );
  }

  Widget _buildBody(List<PendingBike> filtered) {
    if (!AppConfig.isSupabaseConfigured) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 48),
          EmptyStateCard(
            icon: Icons.key_rounded,
            title: 'Supabase Not Configured',
            subtitle:
                'Launch the app with --dart-define=SUPABASE_URL=... and '
                '--dart-define=SUPABASE_ANON_KEY=... to load ${AppConfig.pendingTable}. '
                'Never put a service role key in client code.',
            actionLabel: 'Open Settings',
            onAction: widget.onOpenSettings,
          ),
        ],
      );
    }

    if (widget.isLoading && widget.bikes.isEmpty) {
      return const Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(color: BikeDexColors.primaryBright),
            SizedBox(height: 14),
            Text(
              'Loading pending motorcycles…',
              style: TextStyle(color: BikeDexColors.textSecondary),
            ),
          ],
        ),
      );
    }

    if (widget.errorMessage != null && widget.bikes.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 48),
          EmptyStateCard(
            icon: Icons.error_outline_rounded,
            title: 'Could Not Load Queue',
            subtitle: widget.errorMessage!,
            actionLabel: 'Retry',
            onAction: widget.onRefresh,
          ),
        ],
      );
    }

    if (filtered.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 56),
          EmptyStateCard(
            icon: _filter == QueueFilter.all
                ? Icons.inbox_rounded
                : Icons.filter_list_off_rounded,
            title: _filter == QueueFilter.all
                ? 'Queue Is All Clear'
                : 'No Bikes Match Filter',
            subtitle: _filter == QueueFilter.all
                ? 'New motorcycles discovered by the BikeDex scraper will appear here for review.'
                : 'Switch filter chips above to inspect other pending motorcycles.',
            actionLabel: 'Refresh',
            onAction: widget.onRefresh,
          ),
        ],
      );
    }

    return ListView.separated(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
      itemCount: filtered.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final bike = filtered[index];
        return _PendingBikeCard(
          bike: bike,
          onTap: () => widget.onSelectBike(bike),
        );
      },
    );
  }
}

class _PendingBikeCard extends StatelessWidget {
  const _PendingBikeCard({
    required this.bike,
    required this.onTap,
  });

  final PendingBike bike;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final missing = bike.missingCount;

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              BikeImageThumbnail(imageUrl: bike.imageUrl),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            bike.brand.isEmpty ? 'UNKNOWN BRAND' : bike.brand.toUpperCase(),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Color(0xFFA78BFA),
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.7,
                            ),
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          size: 18,
                          color: BikeDexColors.textMuted,
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      bike.model.isEmpty ? 'Unnamed Model' : bike.model,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: BikeDexColors.textPrimary,
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      bike.formattedPriceRange,
                      style: const TextStyle(
                        color: BikeDexColors.textSecondary,
                        fontSize: 13.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        if (missing > 0)
                          StatusBadge.missingFields(missing)
                        else
                          StatusBadge.ready(),
                        if (bike.category.isNotEmpty)
                          StatusBadge(
                            label: bike.category,
                            color: const Color(0xFFC4B5FD),
                            backgroundColor: BikeDexColors.primarySoft,
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

