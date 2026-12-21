import 'package:flutter/material.dart';

class BikeDexColors {
  BikeDexColors._();

  static const Color background = Color(0xFF0B0D17);
  static const Color surface = Color(0xFF131625);
  static const Color surfaceElevated = Color(0xFF1A1E32);
  static const Color border = Color(0xFF24283B);

  static const Color primary = Color(0xFF6D28D9);
  static const Color primaryBright = Color(0xFF7C3AED);
  static const Color primarySoft = Color(0xFF231942);

  static const Color emerald = Color(0xFF10B981);
  static const Color emeraldSoft = Color(0xFF0D2E25);

  static const Color crimson = Color(0xFFEF4444);
  static const Color crimsonSoft = Color(0xFF33151B);

  static const Color amber = Color(0xFFF59E0B);
  static const Color amberSoft = Color(0xFF31240C);

  static const Color textPrimary = Color(0xFFF8FAFC);
  static const Color textSecondary = Color(0xFF94A3B8);
  static const Color textMuted = Color(0xFF64748B);
}

ThemeData buildBikeDexTheme() {
  const colorScheme = ColorScheme.dark(
    primary: BikeDexColors.primaryBright,
    onPrimary: Colors.white,
    secondary: BikeDexColors.primary,
    onSecondary: Colors.white,
    surface: BikeDexColors.surface,
    onSurface: BikeDexColors.textPrimary,
    error: BikeDexColors.crimson,
    onError: Colors.white,
    outline: BikeDexColors.border,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: BikeDexColors.background,
    cardTheme: CardThemeData(
      color: BikeDexColors.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: BikeDexColors.border),
      ),
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: BikeDexColors.background,
      foregroundColor: BikeDexColors.textPrimary,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
        color: BikeDexColors.textPrimary,
        fontSize: 20,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.4,
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: BikeDexColors.surface,
      indicatorColor: BikeDexColors.primarySoft,
      elevation: 0,
      labelTextStyle: WidgetStateProperty.resolveWith((states) {
        final selected = states.contains(WidgetState.selected);
        return TextStyle(
          fontSize: 12,
          fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
          color: selected ? BikeDexColors.textPrimary : BikeDexColors.textSecondary,
        );
      }),
      iconTheme: WidgetStateProperty.resolveWith((states) {
        final selected = states.contains(WidgetState.selected);
        return IconThemeData(
          color: selected ? const Color(0xFFC4B5FD) : BikeDexColors.textSecondary,
        );
      }),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: BikeDexColors.surface,
      selectedColor: BikeDexColors.primarySoft,
      disabledColor: BikeDexColors.surface,
      side: const BorderSide(color: BikeDexColors.border),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
      labelStyle: const TextStyle(
        color: BikeDexColors.textSecondary,
        fontSize: 13,
        fontWeight: FontWeight.w600,
      ),
      secondaryLabelStyle: const TextStyle(
        color: Color(0xFFDDD6FE),
        fontSize: 13,
        fontWeight: FontWeight.w700,
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: BikeDexColors.background,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      labelStyle: const TextStyle(color: BikeDexColors.textSecondary, fontSize: 13),
      hintStyle: const TextStyle(color: BikeDexColors.textMuted, fontSize: 13),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: BikeDexColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: BikeDexColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: BikeDexColors.primaryBright, width: 1.5),
      ),
    ),
    dividerTheme: const DividerThemeData(
      color: BikeDexColors.border,
      thickness: 1,
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: BikeDexColors.surfaceElevated,
      contentTextStyle: const TextStyle(color: BikeDexColors.textPrimary),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: BikeDexColors.border),
      ),
    ),
  );
}

