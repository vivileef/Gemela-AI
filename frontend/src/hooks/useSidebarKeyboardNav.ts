import { useEffect, useRef, type RefObject } from 'react';
import { handleRovingFocus } from '@/lib/focus-trap';

export function useSidebarKeyboardNav(
  navRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const activeIndexRef = useRef(0);

  useEffect(() => {
    if (!enabled || !navRef.current) {
      return;
    }

    const nav = navRef.current;

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const links = Array.from(nav.querySelectorAll<HTMLElement>('a[href]'));
      if (!links.length) {
        return;
      }

      const currentIndex = links.findIndex((link) => link === document.activeElement);
      const resolvedIndex = currentIndex >= 0 ? currentIndex : activeIndexRef.current;

      const nextIndex = handleRovingFocus(event, links, resolvedIndex, (index) => {
        activeIndexRef.current = index;
      });

      if (nextIndex !== null) {
        activeIndexRef.current = nextIndex;
      }
    };

    nav.addEventListener('keydown', onKeyDown as unknown as EventListener);
    return () => nav.removeEventListener('keydown', onKeyDown as unknown as EventListener);
  }, [enabled, navRef]);
}
