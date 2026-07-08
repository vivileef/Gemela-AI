/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import {
  focusFirstElement,
  FOCUSABLE_SELECTOR,
  getFocusableElements,
  handleFocusTrap,
  handleRovingFocus,
} from '@/lib/focus-trap';

function mountContainer(container: HTMLDivElement) {
  document.body.appendChild(container);

  container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR).forEach((element) => {
    Object.defineProperty(element, 'offsetParent', {
      configurable: true,
      get: () => document.body,
    });
  });
}

describe('focus-trap', () => {
  it('collects focusable elements inside a container', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <button id="first">First</button>
      <button id="second" disabled>Second</button>
      <a href="/next" id="third">Third</a>
    `;
    mountContainer(container);

    const focusable = getFocusableElements(container);
    expect(focusable.map((element) => element.id)).toEqual(['first', 'third']);

    container.remove();
  });

  it('wraps focus from last to first element on Tab', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <button id="first">First</button>
      <button id="last">Last</button>
    `;
    mountContainer(container);

    const [first, last] = getFocusableElements(container);
    last.focus();

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true });
    Object.defineProperty(event, 'preventDefault', { value: () => undefined });

    handleFocusTrap(event, container);

    expect(document.activeElement).toBe(first);

    container.remove();
  });

  it('focuses the first element in a container', () => {
    const container = document.createElement('div');
    container.innerHTML = `<button id="first">First</button><button id="second">Second</button>`;
    mountContainer(container);

    focusFirstElement(container);
    expect(document.activeElement?.id).toBe('first');

    container.remove();
  });

  it('moves roving focus with arrow keys', () => {
    const first = document.createElement('button');
    first.textContent = 'One';
    const second = document.createElement('button');
    second.textContent = 'Two';
    document.body.append(first, second);

    first.focus();

    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true });
    Object.defineProperty(event, 'preventDefault', { value: () => undefined });

    const nextIndex = handleRovingFocus(event, [first, second], 0, () => undefined);
    expect(nextIndex).toBe(1);
    expect(document.activeElement).toBe(second);

    first.remove();
    second.remove();
  });
});
