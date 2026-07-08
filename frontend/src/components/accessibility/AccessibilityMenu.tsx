import { useEffect, useRef } from 'react';
import { Accessibility, Keyboard, RotateCcw, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useI18n } from '@/hooks/useI18n';
import { announce } from '@/stores/live-announcer.store';
import { useAccessibilityStore, type FontScale } from '@/stores/accessibility.store';

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-4 py-3 transition hover:border-primary-400/40">
      <span>
        <span className="block text-sm font-medium text-[var(--text)]">{label}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-[var(--text-muted)]">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 rounded accent-primary-600"
      />
    </label>
  );
}

const fontScaleOptions: FontScale[] = ['normal', 'large', 'xlarge'];

export function AccessibilityMenu() {
  const { t } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);
  const menuOpen = useAccessibilityStore((state) => state.menuOpen);
  const setMenuOpen = useAccessibilityStore((state) => state.setMenuOpen);
  const setShortcutsOpen = useAccessibilityStore((state) => state.setShortcutsOpen);
  const fontScale = useAccessibilityStore((state) => state.fontScale);
  const highContrast = useAccessibilityStore((state) => state.highContrast);
  const reducedMotion = useAccessibilityStore((state) => state.reducedMotion);
  const enhancedFocus = useAccessibilityStore((state) => state.enhancedFocus);
  const dyslexiaFont = useAccessibilityStore((state) => state.dyslexiaFont);
  const setFontScale = useAccessibilityStore((state) => state.setFontScale);
  const setHighContrast = useAccessibilityStore((state) => state.setHighContrast);
  const setReducedMotion = useAccessibilityStore((state) => state.setReducedMotion);
  const setEnhancedFocus = useAccessibilityStore((state) => state.setEnhancedFocus);
  const setDyslexiaFont = useAccessibilityStore((state) => state.setDyslexiaFont);
  const resetPreferences = useAccessibilityStore((state) => state.resetPreferences);

  useFocusTrap(menuOpen, panelRef);

  const previousMenuOpen = useRef(menuOpen);

  useEffect(() => {
    if (previousMenuOpen.current === menuOpen) {
      return;
    }

    announce(t(menuOpen ? 'a11y.announce.menuOpened' : 'a11y.announce.menuClosed'));
    previousMenuOpen.current = menuOpen;
  }, [menuOpen, t]);

  function announcePreference(messageKey: Parameters<typeof t>[0]) {
    announce(t(messageKey));
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setMenuOpen(!menuOpen)}
        className={cn(
          'fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] text-primary-600 shadow-[var(--shadow-lg)] transition hover:scale-105 hover:border-primary-400/50 hover:bg-[var(--surface-muted)] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-[var(--app-bg)]',
          menuOpen && 'border-primary-500/50 bg-primary-500/10',
        )}
        aria-label={t('a11y.openMenu')}
        aria-expanded={menuOpen}
        aria-controls="accessibility-panel"
        title={`${t('a11y.openMenu')} (${t('a11y.shortcut.accessibility')})`}
      >
        <Accessibility className="h-5 w-5" />
      </button>

      {menuOpen ? (
        <div
          ref={panelRef}
          id="accessibility-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="accessibility-panel-title"
          className="fixed bottom-20 right-5 z-40 w-[min(92vw,22rem)] overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-lg)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Accessibility className="h-4 w-4 text-primary-500" />
              <h2 id="accessibility-panel-title" className="text-sm font-semibold text-[var(--text)]">
                {t('a11y.title')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
              aria-label={t('closeMenu')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[min(70vh,32rem)] space-y-4 overflow-y-auto p-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                {t('a11y.textSize')}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {fontScaleOptions.map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => {
                      setFontScale(scale);
                      announcePreference(`a11y.announce.fontScale.${scale}`);
                    }}
                    className={cn(
                      'rounded-xl border px-2 py-2 text-xs font-medium transition',
                      fontScale === scale
                        ? 'border-primary-500 bg-primary-500/15 text-primary-700 dark:text-primary-200'
                        : 'border-[var(--border)] text-[var(--text-muted)] hover:border-primary-400/40',
                    )}
                    aria-pressed={fontScale === scale}
                  >
                    {t(`a11y.fontScale.${scale}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <ToggleRow
                label={t('a11y.highContrast')}
                description={t('a11y.highContrastDesc')}
                checked={highContrast}
                onChange={(enabled) => {
                  setHighContrast(enabled);
                  announcePreference(enabled ? 'a11y.announce.highContrastOn' : 'a11y.announce.highContrastOff');
                }}
              />
              <ToggleRow
                label={t('a11y.reducedMotion')}
                description={t('a11y.reducedMotionDesc')}
                checked={reducedMotion}
                onChange={(enabled) => {
                  setReducedMotion(enabled);
                  announcePreference(enabled ? 'a11y.announce.reducedMotionOn' : 'a11y.announce.reducedMotionOff');
                }}
              />
              <ToggleRow
                label={t('a11y.enhancedFocus')}
                description={t('a11y.enhancedFocusDesc')}
                checked={enhancedFocus}
                onChange={(enabled) => {
                  setEnhancedFocus(enabled);
                  announcePreference(enabled ? 'a11y.announce.enhancedFocusOn' : 'a11y.announce.enhancedFocusOff');
                }}
              />
              <ToggleRow
                label={t('a11y.dyslexiaFont')}
                description={t('a11y.dyslexiaFontDesc')}
                checked={dyslexiaFont}
                onChange={(enabled) => {
                  setDyslexiaFont(enabled);
                  announcePreference(enabled ? 'a11y.announce.dyslexiaFontOn' : 'a11y.announce.dyslexiaFontOff');
                }}
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setShortcutsOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
              >
                <Keyboard className="h-3.5 w-3.5" />
                {t('a11y.viewShortcuts')}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetPreferences();
                  announce(t('a11y.announce.reset'));
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('a11y.reset')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
