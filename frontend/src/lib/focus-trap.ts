export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function hasLayoutBox(element: HTMLElement): boolean {
  return (
    element.offsetParent !== null ||
    element.getClientRects().length > 0 ||
    element.offsetWidth > 0 ||
    element.offsetHeight > 0
  );
}

function isFocusableVisible(element: HTMLElement): boolean {
  if (!element.isConnected || element.hidden) {
    return false;
  }

  const style = window.getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false;
  }

  if (hasLayoutBox(element)) {
    return true;
  }

  // Dialog controls should stay focusable before the first layout pass.
  return element.closest('[role="dialog"], [aria-modal="true"]') !== null;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.hasAttribute('disabled') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      element.tabIndex !== -1 &&
      isFocusableVisible(element),
  );
}

export function handleFocusTrap(event: KeyboardEvent, container: HTMLElement): void {
  if (event.key !== 'Tab') {
    return;
  }

  const focusable = getFocusableElements(container);

  if (!focusable.length) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;

  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
    return;
  }

  if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

export function focusFirstElement(container: HTMLElement): void {
  getFocusableElements(container)[0]?.focus();
}

export function handleRovingFocus(
  event: KeyboardEvent,
  items: HTMLElement[],
  currentIndex: number,
  onIndexChange: (index: number) => void,
): number | null {
  if (!items.length) {
    return null;
  }

  let nextIndex: number | null = null;

  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    nextIndex = (currentIndex + 1) % items.length;
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    nextIndex = (currentIndex - 1 + items.length) % items.length;
  } else if (event.key === 'Home') {
    nextIndex = 0;
  } else if (event.key === 'End') {
    nextIndex = items.length - 1;
  }

  if (nextIndex === null) {
    return null;
  }

  event.preventDefault();
  items[nextIndex]?.focus();
  onIndexChange(nextIndex);
  return nextIndex;
}
