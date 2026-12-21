import 'package:flutter/material.dart';
import '../theme/bikedex_theme.dart';

class BikeImageThumbnail extends StatelessWidget {
  const BikeImageThumbnail({
    super.key,
    required this.imageUrl,
    this.width = 88,
    this.height = 68,
    this.borderRadius = 12,
  });

  final String imageUrl;
  final double width;
  final double height;
  final double borderRadius;

  @override
  Widget build(BuildContext context) {
    final trimmed = imageUrl.trim();
    final hasValidUrl =
        trimmed.startsWith('http://') || trimmed.startsWith('https://');

    return ClipRRect(
      borderRadius: BorderRadius.circular(borderRadius),
      child: Container(
        width: width,
        height: height,
        decoration: BoxDecoration(
          color: BikeDexColors.background,
          borderRadius: BorderRadius.circular(borderRadius),
          border: Border.all(color: BikeDexColors.border),
        ),
        child: hasValidUrl
            ? Image.network(
                trimmed,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => const _PlaceholderIcon(),
                loadingBuilder: (context, child, progress) {
                  if (progress == null) return child;
                  return const Center(
                    child: SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: BikeDexColors.primaryBright,
                      ),
                    ),
                  );
                },
              )
            : const _PlaceholderIcon(),
      ),
    );
  }
}

class _PlaceholderIcon extends StatelessWidget {
  const _PlaceholderIcon();

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0xFF1A1736),
            BikeDexColors.background,
          ],
        ),
      ),
      child: const Center(
        child: Icon(
          Icons.two_wheeler_rounded,
          color: BikeDexColors.textMuted,
          size: 28,
        ),
      ),
    );
  }
}

