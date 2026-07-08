import { useLiveAnnouncerStore } from '@/stores/live-announcer.store';

export function LiveAnnouncer() {
  const politeMessage = useLiveAnnouncerStore((state) => state.politeMessage);
  const assertiveMessage = useLiveAnnouncerStore((state) => state.assertiveMessage);

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
        {politeMessage}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true" role="alert">
        {assertiveMessage}
      </div>
    </>
  );
}
