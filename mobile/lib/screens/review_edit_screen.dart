import 'package:flutter/material.dart';
import '../models/pending_bike.dart';
import '../services/supabase_moderation_service.dart';
import '../theme/bikedex_theme.dart';
import '../widgets/bike_image_thumbnail.dart';
import '../widgets/status_badge.dart';

enum _FieldKind { text, integer, decimal }

class _FieldSpec {
  const _FieldSpec({
    required this.key,
    required this.label,
    this.kind = _FieldKind.text,
    this.hint,
    this.unit,
  });

  final String key;
  final String label;
  final _FieldKind kind;
  final String? hint;
  final String? unit;
}

class _FieldGroup {
  const _FieldGroup({
    required this.title,
    required this.icon,
    required this.fields,
    this.initiallyExpanded = true,
  });

  final String title;
  final IconData icon;
  final List<_FieldSpec> fields;
  final bool initiallyExpanded;
}

const List<_FieldGroup> _kFieldGroups = [
  _FieldGroup(
    title: 'General Info',
    icon: Icons.info_outline_rounded,
    initiallyExpanded: true,
    fields: [
      _FieldSpec(key: 'brand', label: 'Brand', hint: 'e.g. Royal Enfield'),
      _FieldSpec(key: 'model', label: 'Model', hint: 'e.g. Himalayan 450'),
      _FieldSpec(key: 'category', label: 'Category', hint: 'e.g. Adventure'),
      _FieldSpec(
        key: 'price_inr',
        label: 'Base Price (INR)',
        kind: _FieldKind.integer,
        hint: 'e.g. 285000',
      ),
      _FieldSpec(
        key: 'price_low',
        label: 'Price Low (INR)',
        kind: _FieldKind.integer,
        hint: 'e.g. 285000',
      ),
      _FieldSpec(
        key: 'price_high',
        label: 'Price High (INR)',
        kind: _FieldKind.integer,
        hint: 'e.g. 298000',
      ),
      _FieldSpec(key: 'price_segment', label: 'Price Segment', hint: 'e.g. Mid-range'),
      _FieldSpec(key: 'release_date', label: 'Release Date', hint: 'YYYY-MM-DD'),
      _FieldSpec(key: 'image_url', label: 'Image URL', hint: 'https://...'),
      _FieldSpec(key: 'source_url', label: 'Source URL', hint: 'https://...'),
    ],
  ),
  _FieldGroup(
    title: 'Engine & Performance',
    icon: Icons.speed_rounded,
    initiallyExpanded: true,
    fields: [
      _FieldSpec(
        key: 'engine_cc',
        label: 'Engine Displacement',
        kind: _FieldKind.decimal,
        unit: 'cc',
      ),
      _FieldSpec(
        key: 'power_bhp',
        label: 'Max Power',
        kind: _FieldKind.decimal,
        unit: 'bhp',
      ),
      _FieldSpec(
        key: 'torque_nm',
        label: 'Max Torque',
        kind: _FieldKind.decimal,
        unit: 'Nm',
      ),
      _FieldSpec(key: 'cylinders', label: 'Cylinders', hint: 'e.g. Single / Parallel Twin'),
      _FieldSpec(
        key: 'cooling_system',
        label: 'Cooling System',
        hint: 'e.g. Liquid Cooled',
      ),
      _FieldSpec(key: 'transmission', label: 'Transmission', hint: 'e.g. 6-speed'),
      _FieldSpec(
        key: 'top_speed_kmph',
        label: 'Top Speed',
        kind: _FieldKind.integer,
        unit: 'km/h',
      ),
      _FieldSpec(
        key: 'mileage_kmpl',
        label: 'Mileage',
        kind: _FieldKind.decimal,
        unit: 'km/l',
      ),
    ],
  ),
  _FieldGroup(
    title: 'Dimensions & Weight',
    icon: Icons.straighten_rounded,
    initiallyExpanded: true,
    fields: [
      _FieldSpec(
        key: 'weight_kg',
        label: 'Kerb Weight',
        kind: _FieldKind.decimal,
        unit: 'kg',
      ),
      _FieldSpec(
        key: 'seat_height_mm',
        label: 'Seat Height',
        kind: _FieldKind.integer,
        unit: 'mm',
      ),
      _FieldSpec(
        key: 'ground_clearance_mm',
        label: 'Ground Clearance',
        kind: _FieldKind.integer,
        unit: 'mm',
      ),
      _FieldSpec(
        key: 'fuel_tank_l',
        label: 'Fuel Tank Capacity',
        kind: _FieldKind.decimal,
        unit: 'L',
      ),
    ],
  ),
  _FieldGroup(
    title: 'Brakes & Wheels',
    icon: Icons.tire_repair_rounded,
    initiallyExpanded: false,
    fields: [
      _FieldSpec(key: 'front_brake', label: 'Front Brake', hint: 'e.g. 320mm Disc'),
      _FieldSpec(key: 'rear_brake', label: 'Rear Brake', hint: 'e.g. 270mm Disc'),
      _FieldSpec(key: 'wheel_type', label: 'Wheel Type', hint: 'e.g. Alloy / Spoke'),
    ],
  ),
  _FieldGroup(
    title: 'Riding Posture & Rider Height',
    icon: Icons.accessibility_new_rounded,
    initiallyExpanded: false,
    fields: [
      _FieldSpec(
        key: 'riding_posture',
        label: 'Riding Posture',
        hint: 'Upright / Relaxed / Aggressive / Touring / Adventure',
      ),
      _FieldSpec(
        key: 'recommended_min_height_cm',
        label: 'Recommended Min Rider Height',
        kind: _FieldKind.integer,
        unit: 'cm',
      ),
    ],
  ),
  _FieldGroup(
    title: 'BikeDex Scores (Optional)',
    icon: Icons.bar_chart_rounded,
    initiallyExpanded: false,
    fields: [
      _FieldSpec(key: 'city_score', label: 'City Score (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'highway_score', label: 'Highway Score (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'touring_score', label: 'Touring Score (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'offroad_score', label: 'Off-Road Score (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'beginner_friendly', label: 'Beginner Friendly (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'maintenance_score', label: 'Maintenance Score (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'pillion_comfort_score', label: 'Pillion Comfort (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'ownership_difficulty', label: 'Ownership Difficulty (1–10)', kind: _FieldKind.decimal),
      _FieldSpec(key: 'overall_score', label: 'Overall Score (1–10)', kind: _FieldKind.decimal),
    ],
  ),
];

enum ReviewOutcome { saved, approved, declined }

class ReviewEditScreen extends StatefulWidget {
  const ReviewEditScreen({
    super.key,
    required this.bike,
    required this.moderationService,
  });

  final PendingBike bike;
  final SupabaseModerationService moderationService;

  @override
  State<ReviewEditScreen> createState() => _ReviewEditScreenState();
}

class _ReviewEditScreenState extends State<ReviewEditScreen> {
  final Map<String, TextEditingController> _controllers = {};
  late PendingBike _currentBike;
  bool _isBusy = false;
  bool _hasUnsavedChanges = false;

  @override
  void initState() {
    super.initState();
    _currentBike = widget.bike;

    for (final group in _kFieldGroups) {
      for (final field in group.fields) {
        final rawVal = _currentBike.raw[field.key];
        final controller = TextEditingController(
          text: rawVal == null ? '' : rawVal.toString(),
        );
        controller.addListener(() {
          if (mounted) {
            setState(() => _hasUnsavedChanges = true);
          }
        });
        _controllers[field.key] = controller;
      }
    }
  }

  @override
  void dispose() {
    for (final controller in _controllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  Map<String, dynamic> _collectUpdates() {
    final updates = <String, dynamic>{};
    for (final group in _kFieldGroups) {
      for (final field in group.fields) {
        final text = _controllers[field.key]?.text.trim() ?? '';
        if (text.isEmpty) {
          updates[field.key] = null;
          continue;
        }

        switch (field.kind) {
          case _FieldKind.integer:
            updates[field.key] = int.tryParse(text) ?? double.tryParse(text)?.round();
            break;
          case _FieldKind.decimal:
            updates[field.key] = double.tryParse(text);
            break;
          case _FieldKind.text:
            updates[field.key] = text;
            break;
        }
      }
    }
    return updates;
  }

  int get _liveMissingCount {
    int count = 0;
    for (final key in PendingBike.requiredTriageFields) {
      final controller = _controllers[key];
      final val = controller != null ? controller.text.trim() : (_currentBike.raw[key]?.toString().trim() ?? '');
      if (val.isEmpty) count++;
    }
    return count;
  }

  Future<void> _handleSaveChanges() async {
    setState(() => _isBusy = true);
    try {
      final updated = await widget.moderationService.saveChanges(
        _currentBike,
        _collectUpdates(),
      );
      if (!mounted) return;
      setState(() {
        _currentBike = updated;
        _hasUnsavedChanges = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Changes saved to pending_bikes.')),
      );
    } catch (err) {
      if (!mounted) return;
      _showError(err.toString());
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  Future<void> _handleApproveAndPublish() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: BikeDexColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: BikeDexColors.border),
        ),
        title: const Text('Approve & Publish?'),
        content: Text(
          _liveMissingCount > 0
              ? 'This bike still has $_liveMissingCount empty field(s). '
                  'Publish ${_currentBike.displayTitle} to public.bikes anyway?'
              : 'Publish ${_currentBike.displayTitle} directly to the live BikeDex catalog?',
          style: const TextStyle(color: BikeDexColors.textSecondary, height: 1.45),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: BikeDexColors.emerald,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Approve & Publish'),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    setState(() => _isBusy = true);
    try {
      await widget.moderationService.approveAndPublish(
        _currentBike,
        _collectUpdates(),
      );
      if (!mounted) return;
      Navigator.pop(context, ReviewOutcome.approved);
    } catch (err) {
      if (!mounted) return;
      _showError(err.toString());
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  Future<void> _handleDecline() async {
    final reasonController = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: BikeDexColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: BikeDexColors.border),
        ),
        title: const Text('Decline Motorcycle?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Remove ${_currentBike.displayTitle} from the pending review queue?',
              style: const TextStyle(color: BikeDexColors.textSecondary),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: reasonController,
              decoration: const InputDecoration(
                labelText: 'Optional note / reason',
                hintText: 'e.g. Duplicate launch or invalid specs',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: BikeDexColors.crimson,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Decline'),
          ),
        ],
      ),
    );

    final reason = reasonController.text.trim();
    reasonController.dispose();

    if (confirmed != true) return;

    setState(() => _isBusy = true);
    try {
      await widget.moderationService.declineBike(
        _currentBike,
        reason: reason.isEmpty ? null : reason,
      );
      if (!mounted) return;
      Navigator.pop(context, ReviewOutcome.declined);
    } catch (err) {
      if (!mounted) return;
      _showError(err.toString());
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: BikeDexColors.crimsonSoft,
        content: Text(
          message,
          style: const TextStyle(color: Color(0xFFFECACA)),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final missing = _liveMissingCount;
    final previewImage = _controllers['image_url']?.text.trim() ?? '';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Review & Edit'),
        actions: [
          TextButton.icon(
            onPressed: _isBusy ? null : _handleSaveChanges,
            icon: Icon(
              Icons.save_outlined,
              size: 18,
              color: _hasUnsavedChanges
                  ? const Color(0xFFC4B5FD)
                  : BikeDexColors.textSecondary,
            ),
            label: Text(
              'Save',
              style: TextStyle(
                color: _hasUnsavedChanges
                    ? const Color(0xFFC4B5FD)
                    : BikeDexColors.textSecondary,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
      body: Stack(
        children: [
          ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
            children: [
              // Header summary card
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      BikeImageThumbnail(
                        imageUrl: previewImage,
                        width: 100,
                        height: 76,
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _currentBike.displayTitle,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: BikeDexColors.textPrimary,
                                fontSize: 17,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              _currentBike.formattedPriceRange,
                              style: const TextStyle(
                                color: BikeDexColors.textSecondary,
                                fontSize: 13.5,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            const SizedBox(height: 8),
                            if (missing > 0)
                              StatusBadge.missingFields(missing)
                            else
                              StatusBadge.ready(),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
              // Grouped specification accordions
              ..._kFieldGroups.map(_buildGroupCard),
            ],
          ),
          if (_isBusy)
            Container(
              color: Colors.black.withValues(alpha: 0.45),
              child: const Center(
                child: CircularProgressIndicator(
                  color: BikeDexColors.primaryBright,
                ),
              ),
            ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
          decoration: const BoxDecoration(
            color: BikeDexColors.surface,
            border: Border(top: BorderSide(color: BikeDexColors.border)),
          ),
          child: Row(
            children: [
              Expanded(
                flex: 4,
                child: OutlinedButton.icon(
                  onPressed: _isBusy ? null : _handleDecline,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: BikeDexColors.crimson,
                    side: BorderSide(
                      color: BikeDexColors.crimson.withValues(alpha: 0.65),
                    ),
                    backgroundColor: BikeDexColors.crimsonSoft,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  icon: const Icon(Icons.close_rounded, size: 19),
                  label: const Text(
                    'Decline',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                flex: 6,
                child: FilledButton.icon(
                  onPressed: _isBusy ? null : _handleApproveAndPublish,
                  style: FilledButton.styleFrom(
                    backgroundColor: BikeDexColors.emerald,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  icon: const Icon(Icons.check_rounded, size: 19),
                  label: const Text(
                    'Approve & Publish',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildGroupCard(_FieldGroup group) {
    final missingInGroup = group.fields.where((field) {
      final isTracked = PendingBike.requiredTriageFields.contains(field.key);
      final text = _controllers[field.key]?.text.trim() ?? '';
      return isTracked && text.isEmpty;
    }).length;

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            initiallyExpanded: group.initiallyExpanded || missingInGroup > 0,
            tilePadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            leading: Icon(group.icon, color: const Color(0xFFA78BFA), size: 20),
            title: Row(
              children: [
                Expanded(
                  child: Text(
                    group.title,
                    style: const TextStyle(
                      color: BikeDexColors.textPrimary,
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (missingInGroup > 0)
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: BikeDexColors.amberSoft,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: BikeDexColors.amber.withValues(alpha: 0.45),
                      ),
                    ),
                    child: Text(
                      '$missingInGroup empty',
                      style: const TextStyle(
                        color: BikeDexColors.amber,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
              ],
            ),
            children: group.fields.map(_buildFieldInput).toList(),
          ),
        ),
      ),
    );
  }

  Widget _buildFieldInput(_FieldSpec field) {
    final controller = _controllers[field.key]!;
    final isRequired = PendingBike.requiredTriageFields.contains(field.key);
    final isEmpty = controller.text.trim().isEmpty;
    final highlightMissing = isRequired && isEmpty;

    final keyboardType = field.kind == _FieldKind.integer
        ? TextInputType.number
        : field.kind == _FieldKind.decimal
            ? const TextInputType.numberWithOptions(decimal: true)
            : TextInputType.text;

    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: TextFormField(
        controller: controller,
        keyboardType: keyboardType,
        style: const TextStyle(
          color: BikeDexColors.textPrimary,
          fontSize: 14,
          fontWeight: FontWeight.w500,
        ),
        decoration: InputDecoration(
          labelText: field.label,
          hintText: field.hint ?? (highlightMissing ? 'Missing — tap to fill' : null),
          suffixText: field.unit,
          suffixStyle: const TextStyle(
            color: BikeDexColors.textMuted,
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
          ),
          fillColor: highlightMissing
              ? BikeDexColors.amberSoft.withValues(alpha: 0.55)
              : BikeDexColors.background,
          labelStyle: TextStyle(
            color: highlightMissing
                ? BikeDexColors.amber
                : BikeDexColors.textSecondary,
            fontSize: 13,
            fontWeight: highlightMissing ? FontWeight.w700 : FontWeight.w500,
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: BorderSide(
              color: highlightMissing
                  ? BikeDexColors.amber.withValues(alpha: 0.65)
                  : BikeDexColors.border,
              width: highlightMissing ? 1.3 : 1,
            ),
          ),
          prefixIcon: highlightMissing
              ? const Icon(
                  Icons.warning_amber_rounded,
                  size: 18,
                  color: BikeDexColors.amber,
                )
              : null,
        ),
      ),
    );
  }
}

