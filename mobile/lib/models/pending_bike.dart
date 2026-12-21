import 'package:intl/intl.dart';

/// Represents a row in Supabase `pending_bikes` matching the `public.bikes` schema.
class PendingBike {
  PendingBike({
    required this.id,
    required this.raw,
    this.status,
    this.createdAt,
  });

  final dynamic id;
  final Map<String, dynamic> raw;
  final String? status;
  final DateTime? createdAt;

  /// Required fields tracked for the missing-field triage badge on queue cards.
  static const List<String> requiredTriageFields = [
    'brand',
    'model',
    'category',
    'price_inr',
    'engine_cc',
    'power_bhp',
    'torque_nm',
    'mileage_kmpl',
    'weight_kg',
    'seat_height_mm',
    'ground_clearance_mm',
    'fuel_tank_l',
    'cylinders',
    'cooling_system',
    'transmission',
    'front_brake',
    'rear_brake',
    'wheel_type',
    'riding_posture',
    'recommended_min_height_cm',
    'image_url',
  ];

  /// Columns stripped when promoting a pending row into `public.bikes`.
  static const Set<String> pendingOnlyColumns = {
    'id',
    'status',
    'created_at',
    'updated_at',
    'reviewed_at',
    'admin_notes',
    'moderation_status',
  };

  factory PendingBike.fromMap(Map<String, dynamic> map) {
    DateTime? parsedDate;
    final rawCreated = map['created_at'] ?? map['updated_at'];
    if (rawCreated is String && rawCreated.isNotEmpty) {
      parsedDate = DateTime.tryParse(rawCreated);
    }

    return PendingBike(
      id: map['id'],
      raw: Map<String, dynamic>.from(map),
      status: map['status']?.toString(),
      createdAt: parsedDate,
    );
  }

  String get brand => (raw['brand'] ?? '').toString().trim();
  String get model => (raw['model'] ?? '').toString().trim();
  String get category => (raw['category'] ?? '').toString().trim();
  String get imageUrl => (raw['image_url'] ?? '').toString().trim();

  String get displayTitle {
    if (brand.isEmpty && model.isEmpty) return 'Untitled Motorcycle';
    return '$brand $model'.trim();
  }

  /// Checks whether a given schema field is considered missing/empty.
  bool isFieldMissing(String key) {
    final val = raw[key];
    if (val == null) return true;
    if (val is String) return val.trim().isEmpty;
    if (val is num) return val.isNaN;
    return false;
  }

  List<String> get missingFields =>
      requiredTriageFields.where(isFieldMissing).toList(growable: false);

  int get missingCount => missingFields.length;

  bool get isReady => missingCount == 0;

  /// Formats `price_low` – `price_high` as compact INR (e.g. `₹1.45L – ₹1.62L`),
  /// falling back to `price_inr`.
  String get formattedPriceRange {
    final low = _toDouble(raw['price_low']);
    final high = _toDouble(raw['price_high']);
    final base = _toDouble(raw['price_inr']);

    if (low != null && low > 0 && high != null && high > 0) {
      final minVal = low <= high ? low : high;
      final maxVal = low <= high ? high : low;
      if (minVal == maxVal) return _formatCompactInr(minVal);
      return '${_formatCompactInr(minVal)} – ${_formatCompactInr(maxVal)}';
    }
    if (low != null && low > 0) return _formatCompactInr(low);
    if (high != null && high > 0) return _formatCompactInr(high);
    if (base != null && base > 0) {
      return NumberFormat.currency(
        locale: 'en_IN',
        symbol: '₹',
        decimalDigits: 0,
      ).format(base);
    }
    return 'Price missing';
  }

  PendingBike copyWithRaw(Map<String, dynamic> updates) {
    return PendingBike(
      id: id,
      raw: {...raw, ...updates},
      status: status,
      createdAt: createdAt,
    );
  }

  /// Builds a clean payload safe for inserting into `public.bikes`.
  Map<String, dynamic> toProductionBikePayload() {
    final payload = <String, dynamic>{};
    raw.forEach((key, value) {
      if (!pendingOnlyColumns.contains(key)) {
        payload[key] = value;
      }
    });
    return payload;
  }

  static double? _toDouble(dynamic value) {
    if (value == null) return null;
    if (value is num) return value.isFinite ? value.toDouble() : null;
    final parsed = double.tryParse(value.toString().trim());
    return (parsed != null && parsed.isFinite) ? parsed : null;
  }

  static String _formatCompactInr(double amount) {
    if (amount >= 10000000) {
      final cr = (amount / 10000000).toStringAsFixed(2);
      return '₹${cr.replaceAll(RegExp(r'\.00$'), '')}Cr';
    }
    if (amount >= 100000) {
      final lakh = (amount / 100000).toStringAsFixed(2);
      return '₹${lakh.replaceAll(RegExp(r'\.00$'), '')}L';
    }
    return NumberFormat.currency(
      locale: 'en_IN',
      symbol: '₹',
      decimalDigits: 0,
    ).format(amount);
  }
}

