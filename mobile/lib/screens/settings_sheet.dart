import 'package:flutter/material.dart';
import '../services/app_config.dart';
import '../services/backend_health_service.dart';
import '../services/notification_service.dart';
import '../services/supabase_moderation_service.dart';
import '../theme/bikedex_theme.dart';

class SettingsSheet extends StatefulWidget {
  const SettingsSheet({
    super.key,
    required this.backendStatus,
    required this.totalBikes,
    required this.moderationService,
    required this.onRetryBackend,
    required this.onAuthChanged,
  });

  final BackendStatus backendStatus;
  final int? totalBikes;
  final SupabaseModerationService moderationService;
  final VoidCallback onRetryBackend;
  final VoidCallback onAuthChanged;

  @override
  State<SettingsSheet> createState() => _SettingsSheetState();
}

class _SettingsSheetState extends State<SettingsSheet> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _busy = false;
  String? _authMessage;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _signIn() async {
    setState(() {
      _busy = true;
      _authMessage = null;
    });
    try {
      await widget.moderationService.signInWithEmail(
        email: _emailController.text.trim(),
        password: _passwordController.text,
      );
      widget.onAuthChanged();
      if (mounted) Navigator.pop(context);
    } catch (err) {
      setState(() => _authMessage = err.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _signOut() async {
    await widget.moderationService.signOut();
    widget.onAuthChanged();
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.moderationService.currentUser;
    final apiColor = widget.backendStatus == BackendStatus.online
        ? BikeDexColors.emerald
        : widget.backendStatus == BackendStatus.offline
            ? BikeDexColors.crimson
            : BikeDexColors.amber;

    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        20,
        20,
        MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
              'BikeDex Admin Settings',
              style: TextStyle(
                color: BikeDexColors.textPrimary,
                fontSize: 18,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 14),
            _StatusRow(
              label: 'Supabase Config',
              value: AppConfig.isSupabaseConfigured ? 'Configured' : 'Missing env',
              color: AppConfig.isSupabaseConfigured
                  ? BikeDexColors.emerald
                  : BikeDexColors.amber,
            ),
            const SizedBox(height: 8),
            _StatusRow(
              label: 'Render API',
              value: widget.backendStatus == BackendStatus.online
                  ? 'Online (${widget.totalBikes ?? '—'} bikes)'
                  : widget.backendStatus.name.toUpperCase(),
              color: apiColor,
            ),
            const SizedBox(height: 8),
            const _StatusRow(
              label: 'Tables',
              value: '${AppConfig.pendingTable} → ${AppConfig.bikesTable}',
              color: Color(0xFFC4B5FD),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: widget.onRetryBackend,
                    icon: const Icon(Icons.refresh_rounded, size: 17),
                    label: const Text('Ping Render'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => NotificationService.showPendingBikeAlert(
                      brand: 'BikeDex',
                      model: 'Test Alert',
                      missingFields: 2,
                    ),
                    icon: const Icon(Icons.notifications_active_outlined, size: 17),
                    label: const Text('Test Alert'),
                  ),
                ),
              ],
            ),
            if (AppConfig.isSupabaseConfigured) ...[
              const Divider(height: 28),
              if (user != null) ...[
                Text(
                  'Signed in as ${user.email ?? user.id}',
                  style: const TextStyle(color: BikeDexColors.textSecondary),
                ),
                const SizedBox(height: 10),
                OutlinedButton.icon(
                  onPressed: _signOut,
                  icon: const Icon(Icons.logout_rounded, size: 18),
                  label: const Text('Sign Out'),
                ),
              ] else ...[
                const Text(
                  'Admin Sign-In (Optional if RLS allows anon)',
                  style: TextStyle(
                    color: BikeDexColors.textPrimary,
                    fontSize: 13.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'Admin Email'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _passwordController,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Password'),
                ),
                if (_authMessage != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    _authMessage!,
                    style: const TextStyle(
                      color: BikeDexColors.crimson,
                      fontSize: 12.5,
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _busy ? null : _signIn,
                    style: FilledButton.styleFrom(
                      backgroundColor: BikeDexColors.primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 13),
                    ),
                    child: _busy
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('Sign In'),
                  ),
                ),
              ],
            ],
          ],
        ),
      ),
    );
  }
}

class _StatusRow extends StatelessWidget {
  const _StatusRow({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: BikeDexColors.background,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: BikeDexColors.border),
      ),
      child: Row(
        children: [
          Text(
            label,
            style: const TextStyle(
              color: BikeDexColors.textSecondary,
              fontSize: 13,
            ),
          ),
          const Spacer(),
          Text(
            value,
            style: TextStyle(
              color: color,
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

