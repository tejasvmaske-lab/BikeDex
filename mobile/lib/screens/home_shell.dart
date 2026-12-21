import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/moderation_log_entry.dart';
import '../models/pending_bike.dart';
import '../services/app_config.dart';
import '../services/backend_health_service.dart';
import '../services/history_log_service.dart';
import '../services/notification_service.dart';
import '../services/supabase_moderation_service.dart';
import '../theme/bikedex_theme.dart';
import 'history_log_screen.dart';
import 'pending_queue_screen.dart';
import 'review_edit_screen.dart';
import 'settings_sheet.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  final _moderationService = SupabaseModerationService();
  final _healthService = BackendHealthService();
  final _historyService = HistoryLogService();

  int _tabIndex = 0;

  List<PendingBike> _pendingBikes = [];
  List<ModerationLogEntry> _historyEntries = [];
  bool _isLoadingQueue = false;
  String? _queueError;

  BackendStatus _backendStatus = BackendStatus.checking;
  int? _totalCatalogBikes;
  String? _backendMessage;
  RealtimeChannel? _realtimeChannel;

  @override
  void initState() {
    super.initState();
    _checkBackendHealth();
    _loadHistory();
    if (AppConfig.isSupabaseConfigured) {
      _refreshQueue();
      _startRealtimeListener();
    }
  }

  @override
  void dispose() {
    _moderationService.unsubscribeChannel(_realtimeChannel);
    super.dispose();
  }

  void _startRealtimeListener() {
    _moderationService.unsubscribeChannel(_realtimeChannel);
    _realtimeChannel = _moderationService.subscribeToPendingChanges(
      onInsert: (bike) {
        NotificationService.showPendingBikeAlert(
          brand: bike.brand.isEmpty ? 'New' : bike.brand,
          model: bike.model.isEmpty ? 'Motorcycle' : bike.model,
          missingFields: bike.missingCount,
        );
      },
      onAnyChange: () {
        if (!mounted) return;
        _refreshQueue();
      },
    );
  }

  Future<void> _checkBackendHealth() async {
    final result = await _healthService.checkHealth(
      onStatusChange: (status) {
        if (!mounted) return;
        setState(() => _backendStatus = status);
      },
    );
    if (!mounted) return;
    setState(() {
      _backendStatus = result.status;
      _totalCatalogBikes = result.totalBikes;
      _backendMessage = result.message;
    });
  }

  Future<void> _loadHistory() async {
    final entries = await _historyService.loadEntries();
    if (!mounted) return;
    setState(() => _historyEntries = entries);
  }

  Future<void> _refreshQueue() async {
    if (!AppConfig.isSupabaseConfigured) return;

    setState(() {
      _isLoadingQueue = true;
      _queueError = null;
    });

    try {
      final bikes = await _moderationService.fetchPendingBikes();
      if (!mounted) return;
      setState(() => _pendingBikes = bikes);
    } catch (err) {
      if (!mounted) return;
      setState(() => _queueError = err.toString());
    } finally {
      if (mounted) {
        setState(() => _isLoadingQueue = false);
      }
    }
  }

  Future<void> _openReview(PendingBike bike) async {
    final outcome = await Navigator.of(context).push<ReviewOutcome>(
      MaterialPageRoute(
        builder: (_) => ReviewEditScreen(
          bike: bike,
          moderationService: _moderationService,
        ),
      ),
    );

    if (outcome == ReviewOutcome.approved || outcome == ReviewOutcome.declined) {
      final entry = ModerationLogEntry(
        id: '${bike.id ?? DateTime.now().millisecondsSinceEpoch}',
        brand: bike.brand,
        model: bike.model,
        action: outcome == ReviewOutcome.approved
            ? ModerationAction.approved
            : ModerationAction.declined,
        timestamp: DateTime.now(),
        priceRange: bike.formattedPriceRange,
        category: bike.category,
      );
      final updatedLog = await _historyService.addEntry(entry);
      if (!mounted) return;
      setState(() => _historyEntries = updatedLog);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            outcome == ReviewOutcome.approved
                ? '${bike.displayTitle} approved & published to ${AppConfig.bikesTable}.'
                : '${bike.displayTitle} declined and removed from queue.',
          ),
        ),
      );
      await _refreshQueue();
    } else {
      await _refreshQueue();
    }
  }

  void _openSettings() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: BikeDexColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        side: BorderSide(color: BikeDexColors.border),
      ),
      builder: (_) => SettingsSheet(
        backendStatus: _backendStatus,
        totalBikes: _totalCatalogBikes,
        moderationService: _moderationService,
        onRetryBackend: _checkBackendHealth,
        onAuthChanged: () {
          _refreshQueue();
          _startRealtimeListener();
        },
      ),
    );
  }

  Future<void> _clearHistory() async {
    await _historyService.clearAll();
    if (!mounted) return;
    setState(() => _historyEntries = []);
  }

  @override
  Widget build(BuildContext context) {
    final screens = [
      PendingQueueScreen(
        bikes: _pendingBikes,
        isLoading: _isLoadingQueue,
        errorMessage: _queueError,
        backendStatus: _backendStatus,
        backendMessage: _backendMessage,
        onRefresh: _refreshQueue,
        onRetryBackend: _checkBackendHealth,
        onSelectBike: _openReview,
        onOpenSettings: _openSettings,
      ),
      HistoryLogScreen(
        entries: _historyEntries,
        onClearHistory: _clearHistory,
      ),
    ];

    return Scaffold(
      body: IndexedStack(index: _tabIndex, children: screens),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: BikeDexColors.border)),
        ),
        child: NavigationBar(
          selectedIndex: _tabIndex,
          onDestinationSelected: (index) => setState(() => _tabIndex = index),
          destinations: [
            NavigationDestination(
              icon: Badge(
                isLabelVisible: _pendingBikes.isNotEmpty,
                backgroundColor: BikeDexColors.primaryBright,
                label: Text('${_pendingBikes.length}'),
                child: const Icon(Icons.pending_actions_outlined),
              ),
              selectedIcon: Badge(
                isLabelVisible: _pendingBikes.isNotEmpty,
                backgroundColor: BikeDexColors.primaryBright,
                label: Text('${_pendingBikes.length}'),
                child: const Icon(Icons.pending_actions_rounded),
              ),
              label: 'Pending',
            ),
            const NavigationDestination(
              icon: Icon(Icons.history_outlined),
              selectedIcon: Icon(Icons.history_rounded),
              label: 'History',
            ),
          ],
        ),
      ),
    );
  }
}

