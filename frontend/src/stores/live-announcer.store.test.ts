/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLiveAnnouncerStore } from '@/stores/live-announcer.store';

describe('live-announcer store', () => {
  beforeEach(() => {
    useLiveAnnouncerStore.setState({ politeMessage: '', assertiveMessage: '' });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
  });

  it('stores polite announcements', () => {
    useLiveAnnouncerStore.getState().announce('Mensaje de prueba', 'polite');

    expect(useLiveAnnouncerStore.getState().politeMessage).toBe('Mensaje de prueba');
  });

  it('stores assertive announcements separately', () => {
    useLiveAnnouncerStore.getState().announce('Alerta importante', 'assertive');

    expect(useLiveAnnouncerStore.getState().assertiveMessage).toBe('Alerta importante');
  });

  it('ignores empty announcements', () => {
    useLiveAnnouncerStore.getState().clear('polite');
    useLiveAnnouncerStore.getState().announce('   ', 'polite');

    expect(useLiveAnnouncerStore.getState().politeMessage).toBe('');
  });
});
