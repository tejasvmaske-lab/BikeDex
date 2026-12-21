enum ModerationAction { approved, declined }

class ModerationLogEntry {
  const ModerationLogEntry({
    required this.id,
    required this.brand,
    required this.model,
    required this.action,
    required this.timestamp,
    this.priceRange,
    this.category,
    this.note,
  });

  final String id;
  final String brand;
  final String model;
  final ModerationAction action;
  final DateTime timestamp;
  final String? priceRange;
  final String? category;
  final String? note;

  String get displayTitle => '$brand $model'.trim();

  Map<String, dynamic> toJson() => {
        'id': id,
        'brand': brand,
        'model': model,
        'action': action.name,
        'timestamp': timestamp.toIso8601String(),
        'price_range': priceRange,
        'category': category,
        'note': note,
      };

  factory ModerationLogEntry.fromJson(Map<String, dynamic> json) {
    return ModerationLogEntry(
      id: (json['id'] ?? '').toString(),
      brand: (json['brand'] ?? '').toString(),
      model: (json['model'] ?? '').toString(),
      action: json['action'] == 'declined'
          ? ModerationAction.declined
          : ModerationAction.approved,
      timestamp: DateTime.tryParse((json['timestamp'] ?? '').toString()) ??
          DateTime.now(),
      priceRange: json['price_range']?.toString(),
      category: json['category']?.toString(),
      note: json['note']?.toString(),
    );
  }
}

