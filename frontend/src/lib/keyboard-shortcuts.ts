import type { TranslationKey } from '@/lib/i18n';
import type { UserRole } from '@/types';

export interface KeyboardShortcut {
  id: string;
  keys: string;
  descriptionKey: TranslationKey;
  roles?: UserRole[];
  action: 'navigate' | 'toggle-accessibility' | 'toggle-shortcuts';
  path?: string;
}

export const GLOBAL_SHORTCUTS: KeyboardShortcut[] = [
  {
    id: 'shortcuts-help',
    keys: 'Shift + ?',
    descriptionKey: 'a11y.shortcut.showHelp',
    action: 'toggle-shortcuts',
  },
  {
    id: 'accessibility-menu',
    keys: 'Alt + A',
    descriptionKey: 'a11y.shortcut.accessibility',
    action: 'toggle-accessibility',
  },
  {
    id: 'nav-dashboard',
    keys: 'Alt + D',
    descriptionKey: 'a11y.shortcut.dashboard',
    action: 'navigate',
    path: '/dashboard',
  },
  {
    id: 'nav-my-health',
    keys: 'Alt + H',
    descriptionKey: 'a11y.shortcut.myHealth',
    action: 'navigate',
    path: '/my-health',
    roles: ['paciente'],
  },
  {
    id: 'nav-patients',
    keys: 'Alt + P',
    descriptionKey: 'a11y.shortcut.patients',
    action: 'navigate',
    path: '/patients',
    roles: ['admin', 'medico'],
  },
  {
    id: 'nav-twin',
    keys: 'Alt + G',
    descriptionKey: 'a11y.shortcut.twin',
    action: 'navigate',
    path: '/digital-twins',
  },
  {
    id: 'nav-messages',
    keys: 'Alt + M',
    descriptionKey: 'a11y.shortcut.messages',
    action: 'navigate',
    path: '/messages',
  },
  {
    id: 'nav-calendar',
    keys: 'Alt + C',
    descriptionKey: 'a11y.shortcut.calendar',
    action: 'navigate',
    path: '/calendar',
  },
  {
    id: 'nav-reports',
    keys: 'Alt + R',
    descriptionKey: 'a11y.shortcut.reports',
    action: 'navigate',
    path: '/reports',
  },
  {
    id: 'nav-settings',
    keys: 'Alt + S',
    descriptionKey: 'a11y.shortcut.settings',
    action: 'navigate',
    path: '/settings',
  },
];

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function getShortcutsForRole(role: UserRole | undefined): KeyboardShortcut[] {
  return GLOBAL_SHORTCUTS.filter((shortcut) => {
    if (!shortcut.roles) {
      return true;
    }

    return role ? shortcut.roles.includes(role) : false;
  });
}
