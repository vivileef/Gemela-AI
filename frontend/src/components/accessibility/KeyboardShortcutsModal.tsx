import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/hooks/useI18n';
import { getShortcutsForRole } from '@/lib/keyboard-shortcuts';
import { useAccessibilityStore } from '@/stores/accessibility.store';
import { useAuthStore } from '@/stores/auth.store';

export function KeyboardShortcutsModal() {
  const { t } = useI18n();
  const shortcutsOpen = useAccessibilityStore((state) => state.shortcutsOpen);
  const setShortcutsOpen = useAccessibilityStore((state) => state.setShortcutsOpen);
  const userRole = useAuthStore((state) => state.user?.role);
  const shortcuts = getShortcutsForRole(userRole);

  return (
    <Modal
      open={shortcutsOpen}
      title={t('a11y.shortcutsTitle')}
      onClose={() => setShortcutsOpen(false)}
      className="max-w-md"
    >
      <p className="mb-4 text-sm leading-relaxed text-[var(--text-muted)]">{t('a11y.shortcutsIntro')}</p>
      <ul className="space-y-2">
        {shortcuts.map((shortcut) => (
          <li
            key={shortcut.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3 py-2.5"
          >
            <span className="text-sm text-[var(--text)]">{t(shortcut.descriptionKey)}</span>
            <kbd className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--text-muted)]">
              {shortcut.keys}
            </kbd>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-[var(--text-muted)]">{t('a11y.shortcutsHint')}</p>
    </Modal>
  );
}
