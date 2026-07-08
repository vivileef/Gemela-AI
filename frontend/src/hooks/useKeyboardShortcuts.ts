import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getShortcutsForRole, isTypingTarget } from '@/lib/keyboard-shortcuts';
import { useAccessibilityStore } from '@/stores/accessibility.store';
import { useAuthStore } from '@/stores/auth.store';
import { useI18n } from '@/hooks/useI18n';
import { announce } from '@/stores/live-announcer.store';

export function useKeyboardShortcuts(enabled = true) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const userRole = useAuthStore((state) => state.user?.role);
  const setMenuOpen = useAccessibilityStore((state) => state.setMenuOpen);
  const setShortcutsOpen = useAccessibilityStore((state) => state.setShortcutsOpen);
  const menuOpen = useAccessibilityStore((state) => state.menuOpen);
  const shortcutsOpen = useAccessibilityStore((state) => state.shortcutsOpen);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const shortcuts = getShortcutsForRole(userRole);

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) {
        return;
      }

      if (event.key === '?' && event.shiftKey) {
        event.preventDefault();
        setShortcutsOpen(!shortcutsOpen);
        setMenuOpen(false);
        return;
      }

      if (event.key === 'Escape') {
        if (menuOpen) {
          event.preventDefault();
          setMenuOpen(false);
        }
        if (shortcutsOpen) {
          event.preventDefault();
          setShortcutsOpen(false);
        }
        return;
      }

      if (!event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === 'a') {
        event.preventDefault();
        setMenuOpen(!menuOpen);
        setShortcutsOpen(false);
        return;
      }

      for (const shortcut of shortcuts) {
        if (shortcut.action !== 'navigate' || !shortcut.path) {
          continue;
        }

        const shortcutKey = shortcut.keys.split('+').pop()?.trim().toLowerCase();
        if (shortcutKey === key) {
          event.preventDefault();
          navigate(shortcut.path);
          announce(`${t('a11y.navigatedToPrefix')} ${t(shortcut.descriptionKey)}`);
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    enabled,
    menuOpen,
    navigate,
    setMenuOpen,
    setShortcutsOpen,
    shortcutsOpen,
    t,
    userRole,
  ]);
}
