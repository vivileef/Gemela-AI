import { useEffect, useRef, type RefObject } from 'react';
import { focusFirstElement, handleFocusTrap } from '@/lib/focus-trap';

export function useFocusTrap(active: boolean, containerRef: RefObject<HTMLElement | null>) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active || !containerRef.current) {
      return;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const container = containerRef.current;
    focusFirstElement(container);

    const onKeyDown = (event: KeyboardEvent) => {
      if (!containerRef.current) {
        return;
      }

      handleFocusTrap(event, containerRef.current);
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [active, containerRef]);
}
